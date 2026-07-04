import Link from "next/link"
import { Mail, Phone, MapPin } from "lucide-react"
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa"

export default function Footer() {
  return (
    <footer className="bg-[#0e0d0b] text-white/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">

          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-5">
              <div>
                <span className="text-2xl font-serif text-white tracking-wide">AuraFresh</span>
                <p className="text-[10px] text-[#D4AF7A]/80 tracking-[0.25em] uppercase mt-1">
                  Premium Fragrances
                </p>
              </div>
            </Link>

            <p className="text-sm text-white/40 leading-relaxed mb-7">
              Discover your signature scent. We bring you premium perfumes crafted
              for true fragrance lovers.
            </p>

            <div className="flex gap-3">
              <a
                href="https://www.facebook.com/Aurafresh804"
                target="_blank"
                className="h-9 w-9 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors"
              >
                <FaFacebookF size={14} />
              </a>
              <a
                href="https://www.instagram.com/aurafresh804/"
                target="_blank"
                className="h-9 w-9 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors"
              >
                <FaInstagram size={14} />
              </a>
              <a
                href="https://www.tiktok.com/@aurafresh804"
                target="_blank"
                className="h-9 w-9 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:border-[#D4AF7A] hover:text-[#D4AF7A] transition-colors"
              >
                <FaTiktok size={14} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-6 text-[11px] uppercase tracking-[0.2em]">
              Quick Links
            </h3>
            <ul className="space-y-3.5">
              <li><Link href="/" className="hover:text-[#D4AF7A] text-sm transition-colors">Home</Link></li>
              <li><Link href="/products" className="hover:text-[#D4AF7A] text-sm transition-colors">Shop All</Link></li>
              <li><Link href="/cart" className="hover:text-[#D4AF7A] text-sm transition-colors">Cart</Link></li>
              <li><Link href="/checkout" className="hover:text-[#D4AF7A] text-sm transition-colors">Checkout</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="text-white font-semibold mb-6 text-[11px] uppercase tracking-[0.2em]">
              Policies
            </h3>
            <ul className="space-y-3.5">
              <li>
                <Link href="/privacy-policy" className="hover:text-[#D4AF7A] text-sm transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-[#D4AF7A] text-sm transition-colors">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-[#D4AF7A] text-sm transition-colors">
                  Shipping Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-6 text-[11px] uppercase tracking-[0.2em]">
              Contact
            </h3>

            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-[#D4AF7A] mt-0.5 shrink-0" strokeWidth={1.5} />
                <span className="text-sm">Rawalpindi, Punjab, Pakistan</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#D4AF7A] shrink-0" strokeWidth={1.5} />
                <a href="tel:03085088464" className="text-sm hover:text-[#D4AF7A] transition-colors">
                  0308 5088464
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#D4AF7A] shrink-0" strokeWidth={1.5} />
                <a href="mailto:aizaz@aurafresh804.com" className="text-sm hover:text-[#D4AF7A] transition-colors">
                  aizaz@aurafresh804.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col md:flex-row justify-between items-center gap-3">
          <p className="text-xs text-white/30">
            © {new Date().getFullYear()} AuraFresh. All rights reserved.
          </p>
          <div className="flex gap-6 text-xs text-white/30 tracking-wide">
            <span>COD Available</span>
            <span>Authentic Perfumes</span>
            <span>Pakistan Wide Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  )
}