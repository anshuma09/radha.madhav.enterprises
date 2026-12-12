"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Package, User as UserIcon, LogOut, CheckCircle2, Clock, Truck } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { fetchUserOrders } from "@/lib/api/orders";
import { Loader } from "@/components/ui/Loader";

import { Order } from "@/types";
import { Lock, Save, X as CloseIcon, AlertTriangle, Trash2 } from "lucide-react";
import { cancelOrder } from "@/lib/api/orders";
import { useToast } from "@/context/ToastContext";
import { useSettings } from "@/context/SettingsContext";

export default function ProfilePage() {
  const { user, logout, updateProfile, updatePassword, isLoading: authLoading } = useAuth();
  const { settings } = useSettings();
  const router = useRouter();
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<"orders" | "settings">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    companyName: user?.companyName || "",
    gstin: user?.gstin || "",
    newPassword: "",
    confirmPassword: ""
  });

  useEffect(() => {
    if (user) {
      setSettingsForm(prev => ({
        ...prev,
        name: user.name,
        phone: user.phone || "",
        companyName: user.companyName || "",
        gstin: user.gstin || ""
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/login");
      return;
    }

    if (user) {
      const loadOrders = async () => {
        try {
          const data = await fetchUserOrders(user.id);
          setOrders(data as any);
        } catch (error) {
          console.error("Failed to load orders", error);
        } finally {
          setIsLoadingOrders(false);
        }
      };
      loadOrders();
    }
  }, [user, authLoading, router]);

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const handleCancelOrder = async (orderId: string, isPrepaid: boolean) => {
    if (!window.confirm("Are you sure you want to cancel this order? This action cannot be undone.")) {
      return;
    }

    try {
      await cancelOrder(orderId, isPrepaid);
      addToast("Order cancelled successfully", "success");
      if (user) {
        const data = await fetchUserOrders(user.id);
        setOrders(data as any);
      }
    } catch (error: any) {
      addToast(error.message || "Failed to cancel order", "error");
    }
  };

  const canCancelOrder = (order: Order) => {
    if (['shipped', 'delivered', 'cancelled'].includes(order.status)) {
      return { can: false, reason: `Order is already ${order.status}` };
    }
    
    const orderDate = new Date(order.createdAt);
    const now = new Date();
    const diffHours = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60);
    const windowHours = settings.operations.cancellationWindowHours || 24;
    
    if (diffHours > windowHours) {
      return { can: false, reason: `Cancellation window (${windowHours}h) has passed` };
    }
    
    return { can: true };
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processing': return <Clock className="w-5 h-5 text-amber-500" />;
      case 'shipped': return <Truck className="w-5 h-5 text-blue-500" />;
      case 'delivered': return <CheckCircle2 className="w-5 h-5 text-sage" />;
      default: return <Package className="w-5 h-5 text-foreground/50" />;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-6 md:py-16 lg:max-w-6xl">
      <div className="flex flex-col md:flex-row gap-6 md:gap-8 lg:gap-12">
        {/* Sidebar */}
        <div className="w-full md:w-1/4">
          <div className="bg-primary/10 rounded-2xl p-4 sm:p-6 border border-primary/30 top-24 md:sticky">
            <div className="flex items-center justify-between md:justify-start gap-3 sm:gap-4 mb-4 md:mb-8">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-foreground text-white flex items-center justify-center font-serif text-lg sm:text-xl shrink-0">
                  {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif font-semibold text-base sm:text-lg truncate">{user?.name || "User"}</h2>
                  <p className="text-xs text-foreground/60 truncate">{user?.email || ""}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="md:hidden p-2 rounded-lg text-rose hover:bg-rose/10 transition-colors shrink-0"
                aria-label="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <nav className="grid grid-cols-2 md:grid-cols-1 gap-2 md:mb-8">
              <button
                onClick={() => setActiveTab("orders")}
                className={`w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === "orders" ? "bg-white text-rose shadow-sm" : "text-foreground/70 hover:bg-white/50"
                }`}
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>Orders</span>
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={`w-full flex items-center justify-center md:justify-start gap-2 md:gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === "settings" ? "bg-white text-rose shadow-sm" : "text-foreground/70 hover:bg-white/50"
                }`}
              >
                <UserIcon className="w-4 h-4 shrink-0" />
                <span>Settings</span>
              </button>
            </nav>

            <button
              onClick={handleLogout}
              className="hidden md:flex w-full items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-rose hover:bg-rose/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="w-full md:w-3/4">


          {activeTab === "orders" ? (
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif font-semibold mb-5 sm:mb-8">Your Orders</h1>
              
              <div className="space-y-5 sm:space-y-8">
                {isLoadingOrders ? (
                  <div className="py-20 flex justify-center">
                    <Loader size="md" />
                  </div>
                ) : orders.length > 0 ? (
                  orders.map((order) => (
                    <div key={order.id} className="bg-white border text-foreground/90 border-secondary rounded-xl overflow-hidden">
                      <div className="bg-primary/20 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-secondary">
                        <div className="flex gap-4 sm:gap-8">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-foreground/60 font-medium mb-1">Order Placed</p>
                            <p className="text-sm font-medium">{new Date(order.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wider text-foreground/60 font-medium mb-1">Total</p>
                            <p className="text-sm font-medium">{formatPrice(order.finalAmount || order.total)}</p>
                          </div>
                        </div>
                        <div className="sm:text-right">
                          <p className="text-xs uppercase tracking-wider text-foreground/60 font-medium mb-1">Order Number</p>
                          <p className="text-sm font-medium">{order.id}</p>
                        </div>
                      </div>

                      <div className="p-6">
                        <div className="flex items-center gap-3 mb-6 bg-white border border-secondary p-4 rounded-lg inline-flex">
                          {getStatusIcon(order.status)}
                          <span className="font-medium text-sm">
                            {order.status === "processing"
                              ? "Confirmed"
                              : order.status === "pending"
                                ? "Pending Verification"
                                : order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                          </span>
                        </div>

                        {order.items && order.items.length > 0 && (
                          <div className="space-y-4 max-w-2xl">
                            {order.items.map((item: any, i: number) => (
                              <div key={i} className="flex justify-between items-center py-2">
                                <span className="text-sm text-foreground/80">{item.quantity} × {item.product?.name || "Product"}</span>
                                <span className="text-sm font-medium text-foreground/80">{formatPrice(item.price_at_time * item.quantity)}</span>
                              </div>
                            ))}
                          </div>
                        )}

                          <div className="mt-8 pt-6 border-t border-secondary flex flex-wrap gap-4 items-center">
                            {canCancelOrder(order).can ? (
                              <button
                                onClick={() => handleCancelOrder(order.id, order.paymentMethod !== 'cod')}
                                className="text-foreground/40 hover:text-rose font-medium text-sm flex items-center gap-1 ml-auto transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                                Cancel Order
                              </button>
                            ) : order.status !== 'cancelled' && (
                              <span className="text-[10px] text-foreground/30 ml-auto flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                {canCancelOrder(order).reason}
                              </span>
                            )}
                            
                            {order.status === 'cancelled' && (
                              <span className="text-xs font-medium text-rose ml-auto bg-rose/5 px-2 py-1 rounded">
                                This order was cancelled
                              </span>
                            )}
                          </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="bg-white border border-secondary rounded-2xl p-12 text-center">
                    <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Package className="w-8 h-8 text-rose" />
                    </div>
                    <h3 className="text-xl font-serif font-semibold mb-2">No orders found</h3>
                    <p className="text-muted-foreground mb-8 max-w-sm mx-auto text-sm">
                      You haven&apos;t placed any orders yet. Browse our wholesale and retail catalog to place your first order.
                    </p>
                    <button 
                      onClick={() => router.push("/shop")}
                      className="bg-navy text-white px-8 py-3 rounded-md font-semibold hover:bg-gold transition-all shadow-md"
                    >
                      Browse Catalog
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <h1 className="text-3xl font-serif font-semibold mb-8">Account Settings</h1>
              
              <div className="bg-white border border-secondary p-8 rounded-2xl shadow-sm max-w-2xl">
                {!isEditing ? (
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Full Name</label>
                        <p className="text-lg font-medium">{user?.name}</p>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Email Address</label>
                        <p className="text-lg font-medium">{user?.email}</p>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Phone</label>
                        <p className="text-lg font-medium text-foreground/60">{user?.phone || "Not set"}</p>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Company / Shop Name (Wholesale)</label>
                        <p className="text-lg font-medium text-foreground/60">{user?.companyName || "Not set"}</p>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Password</label>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground/40 tracking-widest">••••••••</p>
                          <Lock className="w-3.5 h-3.5 text-foreground/20" />
                        </div>
                      </div>
                    </div>
                    
                    <div className="pt-8 border-t border-secondary/50">
                      <button 
                        onClick={() => setIsEditing(true)}
                        className="bg-foreground text-white px-8 py-3 rounded-xl text-sm font-semibold hover:bg-rose transition-all shadow-lg hover:shadow-rose/20 active:scale-95"
                      >
                        Edit Details
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    setIsUpdating(true);
                    try {
                      if (
                        settingsForm.name !== user?.name ||
                        settingsForm.phone !== user?.phone ||
                        settingsForm.companyName !== (user?.companyName || "")
                      ) {
                        await updateProfile(
                          settingsForm.name,
                          settingsForm.phone,
                          settingsForm.companyName
                        );
                        addToast("Profile updated successfully!", "success");
                      }

                      if (settingsForm.newPassword) {
                        if (settingsForm.newPassword !== settingsForm.confirmPassword) {
                          addToast("Passwords do not match", "error");
                          setIsUpdating(false);
                          return;
                        }
                        if (settingsForm.newPassword.length < 6) {
                          addToast("Password must be at least 6 characters", "error");
                          setIsUpdating(false);
                          return;
                        }
                        await updatePassword(settingsForm.newPassword);
                        addToast("Password updated successfully!", "success");
                      }

                      setIsEditing(false);
                      setSettingsForm(prev => ({ ...prev, newPassword: "", confirmPassword: "" }));
                    } catch (error: any) {
                      addToast(error.message || "Failed to update profile", "error");
                    } finally {
                      setIsUpdating(false);
                    }
                  }} className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Full Name</label>
                        <input
                          required
                          type="text"
                          value={settingsForm.name}
                          onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                          className="w-full border border-secondary rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-rose/20 focus:border-rose outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Phone Number</label>
                        <input
                          type="tel"
                          value={settingsForm.phone}
                          onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                          className="w-full border border-secondary rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-rose/20 focus:border-rose outline-none transition-all"
                          placeholder="9896832066"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 font-sans">Company / Shop Name</label>
                        <input
                          type="text"
                          value={settingsForm.companyName}
                          onChange={(e) => setSettingsForm({ ...settingsForm, companyName: e.target.value })}
                          className="w-full border border-secondary rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-rose/20 focus:border-rose outline-none transition-all"
                          placeholder="Optional Business / Shop Name"
                        />
                      </div>
                      <div className="pt-4 border-t border-secondary/50">
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-rose/60 mb-1.5 font-sans">New Password (Optional)</label>
                        <input
                          type="password"
                          placeholder="Minimum 6 characters"
                          value={settingsForm.newPassword}
                          onChange={(e) => setSettingsForm({ ...settingsForm, newPassword: e.target.value })}
                          className="w-full border border-secondary rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-rose/20 focus:border-rose outline-none transition-all mb-4"
                        />
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-rose/60 mb-1.5 font-sans">Confirm New Password</label>
                        <input
                          type="password"
                          placeholder="Repeat new password"
                          value={settingsForm.confirmPassword}
                          onChange={(e) => setSettingsForm({ ...settingsForm, confirmPassword: e.target.value })}
                          className="w-full border border-secondary rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-rose/20 focus:border-rose outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="pt-8 flex gap-4">
                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="flex-1 bg-foreground text-white px-6 py-3 rounded-xl text-sm font-semibold hover:bg-rose transition-all flex items-center justify-center gap-2 disabled:bg-foreground/50 shadow-lg hover:shadow-rose/20"
                      >
                        {isUpdating ? <Loader size="sm" /> : <Save className="w-4 h-4" />}
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          setSettingsForm({ ...settingsForm, newPassword: "", confirmPassword: "" });
                        }}
                        disabled={isUpdating}
                        className="px-6 py-3 rounded-xl text-sm font-semibold border border-secondary text-foreground/60 hover:bg-secondary/20 transition-all flex items-center gap-2"
                      >
                        <CloseIcon className="w-4 h-4" />
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
