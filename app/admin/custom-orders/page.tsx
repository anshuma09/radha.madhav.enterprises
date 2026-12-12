"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Trash2,
  MessageSquare,
  Filter,
  Image as ImageIcon,
  Phone,
  Building2,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { Loader } from "@/components/ui/Loader";
import {
  fetchAllCustomOrders,
  updateCustomOrderStatus,
  deleteCustomOrderRequest,
  BulkQuoteRequest,
} from "@/lib/api/custom-orders";

export default function AdminBulkQuotesPage() {
  const [requests, setRequests] = useState<BulkQuoteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { addToast } = useToast();

  useEffect(() => {
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await fetchAllCustomOrders();
      setRequests(data);
    } catch {
      addToast("Failed to load bulk quotation requests", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (
    id: string,
    newStatus: BulkQuoteRequest["status"]
  ) => {
    try {
      await updateCustomOrderStatus(id, newStatus);
      setRequests(requests.map((r) => (r.id === id ? { ...r, status: newStatus } : r)));
      addToast(`RFQ status updated to ${newStatus}`, "success");
    } catch {
      addToast("Failed to update status", "error");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this quotation request?")) return;
    try {
      await deleteCustomOrderRequest(id);
      setRequests(requests.filter((r) => r.id !== id));
      addToast("Quotation request deleted", "success");
    } catch {
      addToast("Failed to delete request", "error");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "reviewed":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "quoted":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "accepted":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filtered = requests.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.company_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">
            Bulk Orders & Quotation Requests (RFQ)
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Review B2B inquiries, estimated quantities, and issue commercial quotes.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden flex flex-col w-full">
        <div className="p-4 border-b border-secondary flex flex-col lg:flex-row items-center gap-4 justify-between bg-primary">
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by contact, company, email, or specification..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-secondary rounded-lg text-sm focus:outline-none focus:border-gold bg-white"
            />
          </div>

          <div className="flex items-center gap-3 w-full lg:w-auto">
            <Filter className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 border border-secondary rounded-lg text-sm focus:outline-none focus:border-gold bg-white font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="quoted">Quoted</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              {filtered.length} RFQs
            </span>
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-sm whitespace-nowrap min-w-[1000px]">
            <thead className="bg-primary uppercase text-[11px] font-bold tracking-wider text-muted-foreground">
              <tr>
                <th className="px-6 py-4">Client & Organization</th>
                <th className="px-6 py-4">Volume, Budget & Timeline</th>
                <th className="px-6 py-4">Attachment</th>
                <th className="px-6 py-4">Specification</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <MessageSquare className="w-6 h-6 text-slate-300" />
                      <p>No bulk quotation requests found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((request) => (
                  <tr key={request.id} className="hover:bg-primary/50 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{request.name}</span>
                        {request.company_name && (
                          <span className="text-xs font-medium text-navy flex items-center gap-1 mt-0.5">
                            <Building2 className="w-3 h-3 text-gold" />
                            {request.company_name}
                          </span>
                        )}
                        <div className="flex flex-col text-[11px] text-muted-foreground mt-0.5">
                          <span>{request.email}</span>
                          {request.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-2.5 h-2.5" /> {request.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1 text-xs">
                        {request.quantity && (
                          <span className="font-semibold text-foreground">
                            Qty: {request.quantity}
                          </span>
                        )}
                        <span className="text-muted-foreground">Budget: {request.budget}</span>
                        <span className="text-[10px] bg-muted border border-secondary px-2 py-0.5 rounded-full w-fit font-semibold uppercase">
                          {request.timeline}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      {request.image_url ? (
                        <a
                          href={request.image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block w-11 h-11 rounded-lg border border-secondary overflow-hidden hover:ring-2 hover:ring-gold"
                        >
                          <img
                            src={request.image_url}
                            alt="Attachment"
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ) : (
                        <div className="w-11 h-11 rounded-lg border border-dashed border-secondary flex items-center justify-center text-slate-300">
                          <ImageIcon className="w-4 h-4" />
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-5">
                      <div className="max-w-[260px]">
                        {request.product_category && (
                          <span className="text-[10px] font-bold uppercase text-gold block mb-0.5">
                            {request.product_category}
                          </span>
                        )}
                        <p className="text-xs text-muted-foreground truncate">
                          {request.description}
                        </p>
                        <button
                          className="text-[10px] text-navy font-bold uppercase mt-1 hover:underline"
                          onClick={() => alert(request.description)}
                        >
                          Read Full Spec
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <select
                        value={request.status}
                        onChange={(e) => handleStatusUpdate(request.id, e.target.value as any)}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border uppercase tracking-wider cursor-pointer ${getStatusColor(
                          request.status
                        )}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="quoted">Quoted</option>
                        <option value="accepted">Accepted</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="px-6 py-5 text-muted-foreground text-xs">
                      {new Date(request.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <button
                        onClick={() => handleDelete(request.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
