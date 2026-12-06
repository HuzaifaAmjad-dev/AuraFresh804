"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2, Package } from "lucide-react"
import Image from "next/image"
import { getImageUrl } from "@/lib/image"
import { getShippingCost, FREE_SHIPPING_THRESHOLD } from "@/lib/shipping"

interface CartItem {
  id: string
  name: string
  slug: string
  price: number
  image?: string
  quantity: number
}

type PaymentMethod = "COD" | "BANK_TRANSFER"

export default function CheckoutPage() {
  const router = useRouter()
  const [cart, setCart] = useState<CartItem[]>([])
  const [mounted, setMounted] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    notes: "",

    payerName: "",
    paymentScreenshot: "",
  })

  // Payment method state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD")
  const [codBlocked, setCodBlocked] = useState<string[]>([])

  // Coupon state
  const [couponCode, setCouponCode] = useState("")
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null)

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem("cart")
    if (stored) setCart(JSON.parse(stored))
  }, [])

  // Ask the server which cart products do not allow COD
  useEffect(() => {
    if (cart.length === 0) return
    fetch("/api/cod-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: cart.map((i) => i.id) }),
    })
      .then((r) => r.json())
      .then((d) => {
        const blocked: string[] = d.codBlocked ?? []
        setCodBlocked(blocked)
        if (blocked.length > 0) setPaymentMethod("BANK_TRANSFER")
      })
      .catch(() => {})
  }, [cart])

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  const discount = appliedCoupon?.discount ?? 0
  const shipping = getShippingCost(subtotal - discount)
  const total = Math.max(0, subtotal - discount + shipping)

  async function uploadImage(file: File) {
    const formData = new FormData()
    formData.append("file", file)

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    })

    if (!res.ok) throw new Error("Upload failed")

    const data = await res.json()
    return data.url as string
  }

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return toast.error("Enter a coupon code")

    setApplyingCoupon(true)
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, subtotal }),
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.error || "Invalid coupon")

      setAppliedCoupon({ code: data.code, discount: data.discount })
      toast.success(`Coupon applied: Rs ${data.discount} off`)
    } catch (err: any) {
      setAppliedCoupon(null)
      toast.error(err.message)
    } finally {
      setApplyingCoupon(false)
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null)
    setCouponCode("")
  }

  async function handlePlaceOrder() {
    if (cart.length === 0) return toast.error("Your cart is empty")

    if (!form.customerName) return toast.error("Name is required")
    if (!form.customerEmail) return toast.error("Email is required")
    if (!form.customerPhone) return toast.error("Phone is required")
    if (!form.address) return toast.error("Address is required")
    if (!form.city) return toast.error("City is required")
    if (!form.province) return toast.error("Province is required")

    if (paymentMethod === "COD" && codBlocked.length > 0) {
      return toast.error(`Cash on Delivery is not available for: ${codBlocked.join(", ")}`)
    }
    if (paymentMethod === "BANK_TRANSFER" && !form.paymentScreenshot) {
      return toast.error("Please upload your payment screenshot")
    }

    setPlacing(true)

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          subtotal: String(subtotal),
          shippingCost: String(shipping),
          discount: String(discount),
          couponCode: appliedCoupon?.code ?? null,
          total: String(total),
          paymentMethod,

          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            price: item.price,
          })),
        }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        console.error("Order failed:", errData)
        throw new Error(errData.details || errData.error || "Failed to place order")
      }

      const order = await res.json()

      localStorage.removeItem("cart")
      window.dispatchEvent(new Event("cartUpdated"))

      toast.success("Order placed successfully!")
      router.push(`/order-success?order=${order.orderNumber}`)
    } catch (err: any) {
      toast.error(err.message || "Failed to place order. Please try again.")
    } finally {
      setPlacing(false)
    }
  }

  if (!mounted) return null

  if (cart.length === 0) {
    router.push("/cart")
    return null
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">
        Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT SIDE */}
        <div className="lg:col-span-2 space-y-6">

          {/* PERSONAL INFO */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <Input
                placeholder="Full Name"
                value={form.customerName}
                onChange={(e) =>
                  setForm({ ...form, customerName: e.target.value })
                }
              />

              <Input
                placeholder="Email"
                value={form.customerEmail}
                onChange={(e) =>
                  setForm({ ...form, customerEmail: e.target.value })
                }
              />

              <Input
                placeholder="Phone"
                value={form.customerPhone}
                onChange={(e) =>
                  setForm({ ...form, customerPhone: e.target.value })
                }
              />
            </CardContent>
          </Card>

          {/* ADDRESS */}
          <Card>
            <CardHeader>
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <Input
                placeholder="Address"
                value={form.address}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="City"
                  value={form.city}
                  onChange={(e) =>
                    setForm({ ...form, city: e.target.value })
                  }
                />

                <Input
                  placeholder="Province"
                  value={form.province}
                  onChange={(e) =>
                    setForm({ ...form, province: e.target.value })
                  }
                />
              </div>

              <Input
                placeholder="Postal Code"
                value={form.postalCode}
                onChange={(e) =>
                  setForm({ ...form, postalCode: e.target.value })
                }
              />

              <Textarea
                placeholder="Notes"
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
              />
            </CardContent>
          </Card>

          {/* PAYMENT METHOD */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className={`flex items-center gap-2 text-sm ${codBlocked.length > 0 ? "opacity-50" : ""}`}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "COD"}
                  disabled={codBlocked.length > 0}
                  onChange={() => setPaymentMethod("COD")}
                />
                Cash on Delivery
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "BANK_TRANSFER"}
                  onChange={() => setPaymentMethod("BANK_TRANSFER")}
                />
                Bank Transfer
              </label>

              {codBlocked.length > 0 && (
                <p className="text-sm text-red-600 font-medium">
                  Cash on Delivery is not available for: {codBlocked.join(", ")}. Please pay by bank transfer.
                </p>
              )}
            </CardContent>
          </Card>

          {/* BANK TRANSFER ONLY */}
          {paymentMethod === "BANK_TRANSFER" && (
            <>
              <div className="bg-gradient-to-r from-green-600 to-rose-600 text-white rounded-xl p-6 space-y-4 shadow-lg">

                <p className="text-lg md:text-xl font-extrabold tracking-wide">
                  ⚠️ IMPORTANT PAYMENT INSTRUCTIONS
                </p>

                <p className="text-sm md:text-base font-medium">
                  Please transfer your payment to the bank account below:
                </p>

                <div className="bg-white/10 border border-white/20 rounded-lg p-4 text-sm space-y-1 font-medium">
                  <p><span className="font-bold">Bank:</span> United Bank Limited (UBL)</p>
                  <p><span className="font-bold">Account Name:</span> Aizaz Ul Hassan</p>
                  <p><span className="font-bold">Account Number:</span> 0577294618176</p>
                  <p><span className="font-bold">IBAN:</span> PK45UNIL0109000294618176</p>
                </div>

                <p className="text-yellow-200 font-bold text-sm md:text-base">
                  🚫 Your order will NOT be processed until payment is confirmed.
                </p>

                <p className="text-white/90 text-sm md:text-base">
                  After payment, upload your screenshot below. Our team will contact you shortly to confirm your order.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Payment Proof</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">

                  <Input
                    placeholder="Payer Name"
                    value={form.payerName}
                    onChange={(e) =>
                      setForm({ ...form, payerName: e.target.value })
                    }
                  />

                  <Input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return

                      try {
                        setUploading(true)
                        const url = await uploadImage(file)

                        setForm((prev) => ({
                          ...prev,
                          paymentScreenshot: url,
                        }))

                        toast.success("Screenshot uploaded")
                      } catch {
                        toast.error("Upload failed")
                      } finally {
                        setUploading(false)
                      }
                    }}
                  />

                  {uploading && (
                    <p className="text-xs text-gray-500">
                      Uploading...
                    </p>
                  )}

                  {form.paymentScreenshot && (
                    <Image
                      src={form.paymentScreenshot}
                      alt="Payment"
                      width={160}
                      height={160}
                      className="rounded-lg border object-cover"
                    />
                  )}
                </CardContent>
              </Card>
            </>
          )}

        </div>

        {/* RIGHT SIDE */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">

              {cart.map((item) => (
                <div key={item.id} className="flex gap-3">
                  <div className="h-12 w-12 relative">
                    {item.image ? (
                      <Image
                        src={getImageUrl(item.image)}
                        alt={item.name}
                        fill
                        className="object-cover rounded"
                      />
                    ) : (
                      <Package />
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="text-sm">{item.name}</p>
                    <p className="text-xs">x{item.quantity}</p>
                  </div>

                  <p className="text-sm">
                    Rs {(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              ))}

              {/* Coupon input */}
              <div className="flex gap-2 pt-2">
                <Input
                  placeholder="Coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  disabled={!!appliedCoupon}
                />
                {appliedCoupon ? (
                  <Button variant="outline" onClick={handleRemoveCoupon}>
                    Remove
                  </Button>
                ) : (
                  <Button onClick={handleApplyCoupon} disabled={applyingCoupon}>
                    {applyingCoupon ? (
                      <Loader2 className="animate-spin h-4 w-4" />
                    ) : (
                      "Apply"
                    )}
                  </Button>
                )}
              </div>

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>Rs {subtotal.toLocaleString()}</span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount ({appliedCoupon.code})</span>
                    <span>- Rs {discount.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>
                    {shipping === 0 ? "Free" : `Rs ${shipping}`}
                  </span>
                </div>

                {shipping > 0 && (
                  <p className="text-xs text-gray-500">
                    Add Rs {(FREE_SHIPPING_THRESHOLD - (subtotal - discount)).toLocaleString()} more for free shipping
                  </p>
                )}

                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span>Rs {total.toLocaleString()}</span>
                </div>
              </div>

              <Button
                className="w-full"
                onClick={handlePlaceOrder}
                disabled={placing}
              >
                {placing ? (
                  <Loader2 className="animate-spin mr-2" />
                ) : null}
                Place Order
              </Button>

            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}