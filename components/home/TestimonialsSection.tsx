import React from "react";
import { Star, Quote } from "lucide-react";
import { testimonials } from "@/lib/data/testimonials";

export function TestimonialsSection() {
  if (!testimonials || testimonials.length === 0) return null;

  return (
    <section className="py-10 sm:py-14 md:py-20 bg-white">
      <div className="container mx-auto px-3 sm:px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-7 md:mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary border border-secondary text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-navy mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-gold" />
            Client Feedback
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-foreground mt-1 mb-2">
            Trusted by Businesses &amp; Retail Buyers
          </h2>
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-4 md:gap-8 overflow-x-auto pb-2 md:pb-0 snap-x snap-mandatory hide-scrollbar">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="min-w-[82%] sm:min-w-[48%] md:min-w-0 snap-start bg-primary rounded-2xl p-5 sm:p-7 flex flex-col justify-between border border-secondary shadow-xs relative shrink-0"
            >
              <Quote className="w-6 h-6 sm:w-8 sm:h-8 text-navy/15 absolute top-5 right-5" />
              <div>
                <div className="flex gap-1 mb-3.5 sm:mb-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                        i < testimonial.rating ? "fill-gold text-gold" : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-foreground/80 text-xs sm:text-sm leading-relaxed mb-4 sm:mb-6">
                  &ldquo;{testimonial.content}&rdquo;
                </p>
              </div>

              <div className="border-t border-secondary pt-3 sm:pt-4">
                <p className="font-serif font-bold text-foreground text-sm sm:text-base">
                  {testimonial.name}
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">{testimonial.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
