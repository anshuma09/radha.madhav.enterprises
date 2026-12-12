export interface Testimonial {
  id: string;
  name: string;
  role: string;
  content: string;
  rating: number;
}

export const testimonials: Testimonial[] = [
  {
    id: "t-1",
    name: "Ramesh Agarwal",
    role: "Mobile & Accessories Retailer, Mathura",
    content:
      "We regularly source mobile accessories and courier packing materials from Radha Madhav Enterprises. Packing is always secure, slab shipping rates are very fair, and dispatch from Vrindavan reaches on time.",
    rating: 5,
  },
  {
    id: "t-2",
    name: "Sunita Sharma",
    role: "Gift & Stationery Store Owner, Jaipur",
    content:
      "Ordered return gift sets, kids stationery, and fancy bags for our festive counter. Wholesale prices are clearly shown right on every product and every carton arrived neat without missing pieces.",
    rating: 5,
  },
  {
    id: "t-3",
    name: "Deepak Gupta",
    role: "Home Utility & Retail Buyer, Faridabad",
    content:
      "Great variety across kitchen organizers, toys, and daily utility items at honest rates. Paying exact total via the UPI QR was super simple and we received WhatsApp dispatch updates promptly.",
    rating: 5,
  },
];
