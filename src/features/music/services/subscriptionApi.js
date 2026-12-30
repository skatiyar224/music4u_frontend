import { requestJSON } from "./httpClient";
import { notifyAuthChanged } from "@/features/music/lib/session";

export async function fetchPlans() {
  const data = await requestJSON("plans.list");
  return data.plans || data.data || [];
}

export async function fetchMySubscription() {
  return requestJSON("subscription.me");
}

export async function validateCouponCode(couponCode) {
  return requestJSON("subscription.coupon.validate", {
    method: "POST",
    body: { coupon_code: couponCode },
  });
}

export async function checkoutPlan({ planSlug, billingCycle, paymentMethod, couponCode = "" }) {
  const data = await requestJSON("subscription.checkout", {
    method: "POST",
    body: {
      plan_slug: planSlug,
      billing_cycle: billingCycle,
      payment_method: paymentMethod,
      coupon_code: couponCode || undefined,
    },
  });
  if (data?.user) {
    try {
      const raw = JSON.parse(localStorage.getItem("auth.v1") || "null");
      if (raw) {
        localStorage.setItem("auth.v1", JSON.stringify({ ...raw, user: data.user }));
        notifyAuthChanged();
      }
    } catch {}
  }
  return data;
}

export async function cancelMySubscription() {
  const data = await requestJSON("subscription.cancel", { method: "POST" });
  if (data?.user) {
    try {
      const raw = JSON.parse(localStorage.getItem("auth.v1") || "null");
      if (raw) {
        localStorage.setItem("auth.v1", JSON.stringify({ ...raw, user: data.user }));
        notifyAuthChanged();
      }
    } catch {}
  }
  return data;
}
