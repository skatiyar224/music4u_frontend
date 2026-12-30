import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Sparkles, Crown, ShieldCheck, Tag, CreditCard, Smartphone, Building2, X } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/context/AuthContext";
import {
  fetchPlans,
  validateCouponCode,
  checkoutPlan,
} from "@/features/music/services/subscriptionApi";

const INR = (v) => new Intl.NumberFormat("en-IN").format(v);

function CheckoutModal({ plan, billing, onClose, onSuccess }) {
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [upiId, setUpiId] = useState("demo@upi");
  const [cardLast4, setCardLast4] = useState("4242 4242 4242 4242");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!plan) return null;

  const basePrice = billing === "yearly" ? plan.yearly_price : plan.monthly_price;
  const discount = appliedCoupon
    ? appliedCoupon.type === "percent"
      ? Math.round((basePrice * appliedCoupon.value) / 100)
      : Math.min(basePrice, appliedCoupon.value)
    : 0;
  const total = Math.max(0, basePrice - discount);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await validateCouponCode(couponInput.trim());
      setAppliedCoupon(res);
      toast.success(`Coupon ${res.code} applied: ${res.label}`);
    } catch (e) {
      setAppliedCoupon(null);
      toast.error(e?.message || "Invalid coupon");
    }
  };

  const confirmPayment = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await checkoutPlan({
        planSlug: plan.slug,
        billingCycle: billing,
        paymentMethod,
        couponCode: appliedCoupon?.code || "",
      });
      toast.success(res.message || `Upgraded to ${plan.name}!`);
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      toast.error(err?.message || "Checkout failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e1016] p-6 text-white shadow-2xl">
        <button onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 hover:bg-white/20">
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
          <ShieldCheck className="h-4 w-4" /> Instant Activation • Secure Checkout
        </div>
        <h3 className="mt-1 text-xl font-bold">Upgrade to Music4U {plan.name}</h3>
        <p className="text-xs text-white/60 capitalize">{billing} billing • {plan.ad_free ? "Zero Audio & Video Ads" : "Standard tier"}</p>

        <form onSubmit={confirmPayment} className="mt-5 space-y-4">
          {/* Payment Methods */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "upi", label: "UPI", icon: Smartphone },
              { id: "card", label: "Card", icon: CreditCard },
              { id: "netbanking", label: "NetBanking", icon: Building2 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => setPaymentMethod(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                  paymentMethod === id ? "border-white bg-white text-black" : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          {paymentMethod === "upi" && (
            <input
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="Enter UPI ID (e.g. name@okaxis)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:ring-2 ring-white/30"
              required
            />
          )}
          {paymentMethod === "card" && (
            <input
              value={cardLast4}
              onChange={(e) => setCardLast4(e.target.value)}
              placeholder="Card Number"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:ring-2 ring-white/30"
              required
            />
          )}

          {/* Coupon Code */}
          <div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (Try MUSIC50 or WELCOME20)"
                  className="w-full rounded-xl border border-white/15 bg-black/40 py-2 pl-8 pr-3 text-xs outline-none"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold hover:bg-white/20"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <p className="mt-1 text-xs text-emerald-400">
                Applied {appliedCoupon.code}: −₹{INR(discount)} ({appliedCoupon.label})
              </p>
            )}
          </div>

          {/* Order Summary */}
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between text-white/70">
              <span>Music4U {plan.name} ({billing})</span>
              <span>₹{INR(basePrice)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Coupon Discount</span>
                <span>−₹{INR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-white">
              <span>Total Payable</span>
              <span>₹{INR(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500 py-3 text-sm font-bold text-black hover:opacity-95 disabled:opacity-50"
          >
            {busy ? "Activating Plan…" : `Pay ₹${INR(total)} & Activate Now`}
          </button>
        </form>
      </div>
    </div>
  );
}

const PricingPage = () => {
  const navigate = useNavigate();
  const { isLoggedIn, planSlug } = useAuth();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [billing, setBilling] = useState("monthly");
  const [checkoutTarget, setCheckoutTarget] = useState(null);

  useEffect(() => {
    fetchPlans()
      .then(setPlans)
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSelectPlan = (plan) => {
    if (!isLoggedIn) {
      toast.info("Please login to purchase a subscription package");
      navigate("/login", { state: { from: { pathname: "/pricing" } } });
      return;
    }
    if (plan.slug === planSlug) {
      toast.info(`You are already on the ${plan.name} plan`);
      return;
    }
    if (plan.slug === "free") {
      checkoutPlan({ planSlug: "free", billingCycle: "monthly", paymentMethod: "upi" })
        .then(() => toast.success("Switched to Free tier"))
        .catch((e) => toast.error(e?.message || "Failed"));
      return;
    }
    setCheckoutTarget(plan);
  };

  return (
    <div className="relative min-h-screen bg-[#0B0B0F] text-white antialiased pb-16">
      <div className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(1200px_600px_at_50%_-10%,rgba(16,185,129,.22),rgba(2,6,23,0))]" />

      <header className="max-w-7xl mx-auto px-4 pt-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex items-center gap-2 text-sm text-emerald-300">
          <Sparkles size={16} />
          <span>Zero Audio & Video Ads • Lossless Audio • Launch Promo: Use code <b>MUSIC50</b> for 50% OFF</span>
        </div>
        <h1 className="mt-2 text-4xl md:text-5xl font-extrabold tracking-tight">
          Choose Your Music4U Plan
        </h1>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center rounded-2xl border border-white/10 bg-white/5 p-1">
            {["monthly", "yearly"].map((cycle) => (
              <button
                key={cycle}
                onClick={() => setBilling(cycle)}
                className={`rounded-xl px-5 py-2 text-sm font-semibold capitalize transition ${
                  billing === cycle ? "bg-white text-black shadow" : "text-white/75 hover:text-white"
                }`}
              >
                {cycle}
              </button>
            ))}
          </div>
          {billing === "yearly" && (
            <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              Save up to 20% with yearly billing
            </span>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-10">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => <div key={n} className="h-96 rounded-2xl bg-white/5 animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => {
              const price = billing === "monthly" ? plan.monthly_price : plan.yearly_price;
              const isCurrent = isLoggedIn && planSlug === plan.slug;
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white/[0.04] p-6 ${
                    plan.is_popular ? "border-emerald-400/60 ring-2 ring-emerald-400/30" : "border-white/10"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-bold">{plan.name}</h3>
                      {plan.is_popular && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 text-[10px] font-bold text-black">
                          <Crown size={12} /> Popular
                        </span>
                      )}
                      {isCurrent && (
                        <span className="rounded-full border border-cyan-400/40 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-white/65">{plan.tagline}</p>

                    <div className="mt-5 flex items-end gap-1">
                      <span className="text-4xl font-extrabold">₹{INR(price)}</span>
                      <span className="mb-1 text-sm text-white/60">/{billing === "monthly" ? "mo" : "yr"}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${plan.ad_free ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-200"}`}>
                        {plan.ad_free ? "Ad-Free Audio & Video" : "Includes Ads"}
                      </span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 capitalize text-white/80">
                        {plan.audio_quality} audio
                      </span>
                    </div>

                    <ul className="mt-5 space-y-2.5">
                      {(plan.features || []).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-white/85">
                          <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={isCurrent}
                    className={`mt-7 w-full rounded-xl py-2.5 text-sm font-bold transition ${
                      isCurrent
                        ? "bg-white/10 text-white/50 cursor-default"
                        : plan.is_popular
                        ? "bg-emerald-400 text-black hover:bg-emerald-300"
                        : "bg-white text-black hover:bg-white/90"
                    }`}
                  >
                    {isCurrent ? "Active Plan" : price === 0 ? "Switch to Free" : `Get ${plan.name}`}
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>

      <CheckoutModal
        plan={checkoutTarget}
        billing={billing}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={() => navigate("/")}
      />
    </div>
  );
};

export default PricingPage;
