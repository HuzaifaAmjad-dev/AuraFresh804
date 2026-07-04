"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ShoppingCart, Menu, X, User, ChevronDown } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

const policyLinks = [
  { href: "/shipping-policy", label: "Shipping Policy" },
  { href: "/privacy-policy",  label: "Privacy Policy"  },
  { href: "/refund-policy",   label: "Refund Policy"   },
]

export default function Navbar() {
  const pathname  = usePathname()
  const router    = useRouter()
  const userDropdownRef   = useRef<HTMLDivElement>(null)
  const policyDropdownRef = useRef<HTMLDivElement>(null)

  const [menuOpen,        setMenuOpen]        = useState(false)
  const [cartCount,       setCartCount]       = useState(0)
  const [user,            setUser]            = useState<any>(null)
  const [openUserMenu,    setOpenUserMenu]    = useState(false)
  const [openPolicyMenu,  setOpenPolicyMenu]  = useState(false)
  const [mobilePolicyOpen, setMobilePolicyOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  async function loadUser() {
    try {
      const res  = await fetch("/api/auth/me")
      const data = await res.json()
      setUser(data)
    } catch {
      setUser(null)
    }
  }

  useEffect(() => {
    loadUser()
    window.addEventListener("authChanged", loadUser)
    return () => window.removeEventListener("authChanged", loadUser)
  }, [])

  useEffect(() => {
    function loadCart() {
      const cart  = JSON.parse(localStorage.getItem("cart") || "[]")
      const count = cart.reduce((sum: number, item: any) => sum + item.quantity, 0)
      setCartCount(count)
    }
    loadCart()
    window.addEventListener("cartUpdated", loadCart)
    return () => window.removeEventListener("cartUpdated", loadCart)
  }, [])

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8)
    }
    window.addEventListener("scroll", onScroll)
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target as Node))
        setOpenUserMenu(false)
      if (policyDropdownRef.current && !policyDropdownRef.current.contains(e.target as Node))
        setOpenPolicyMenu(false)
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  function logout() {
    document.cookie = "token=; Max-Age=0; path=/"
    setUser(null)
    setOpenUserMenu(false)
    router.push("/")
  }

  const isPolicyActive = policyLinks.some(l => l.href === pathname)

  return (
    <header
      className={cn(
        "sticky top-0 z-50 bg-[#0e0d0b] text-white transition-shadow duration-300",
        scrolled ? "shadow-[0_4px_24px_rgba(0,0,0,0.35)]" : ""
      )}
    >
      {/* Announcement bar — gold, not amber-yellow */}
      <div className="bg-[#D4AF7A] text-[#0e0d0b] text-[11px] tracking-[0.15em] uppercase text-center py-2 font-semibold">
        Free delivery on orders over Rs. 5,000
      </div>

      <div className="max-w-7xl mx-auto flex items-center justify-between h-[72px] px-4 border-b border-white/5">

        <Link href="/" className="flex items-center">
          <Image src="/images/logo.png" alt="AuraFresh" width={48} height={48} />
        </Link>

        {/* DESKTOP NAV — wider tracking, thinner weight, gold underline on active */}
        <nav className="hidden md:flex gap-10 items-center">
          <Link
            href="/"
            className={cn(
              "text-[13px] tracking-wide font-medium text-white/70 hover:text-white transition-colors relative py-2",
              pathname === "/" && "text-white after:absolute after:left-0 after:right-0 after:-bottom-[1px] after:h-[1.5px] after:bg-[#D4AF7A]"
            )}
          >
            Home
          </Link>

          <Link
            href="/products"
            className={cn(
              "text-[13px] tracking-wide font-medium text-white/70 hover:text-white transition-colors relative py-2",
              pathname === "/products" && "text-white after:absolute after:left-0 after:right-0 after:-bottom-[1px] after:h-[1.5px] after:bg-[#D4AF7A]"
            )}
          >
            Shop
          </Link>

          <Link
            href="/about"
            className={cn(
              "text-[13px] tracking-wide font-medium text-white/70 hover:text-white transition-colors relative py-2",
              pathname === "/about" && "text-white after:absolute after:left-0 after:right-0 after:-bottom-[1px] after:h-[1.5px] after:bg-[#D4AF7A]"
            )}
          >
            About Us
          </Link>

          <div className="relative" ref={policyDropdownRef}>
            <button
              onClick={() => setOpenPolicyMenu(v => !v)}
              className={cn(
                "flex items-center gap-1.5 text-[13px] tracking-wide font-medium text-white/70 hover:text-white transition-colors py-2",
                isPolicyActive && "text-white"
              )}
            >
              Policies
              <ChevronDown className={cn("h-3 w-3 transition-transform duration-200", openPolicyMenu && "rotate-180")} />
            </button>

            {openPolicyMenu && (
              <div className="absolute left-0 top-full mt-4 w-56 bg-white text-gray-900 rounded-lg shadow-2xl border border-black/5 overflow-hidden z-50">
                {policyLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpenPolicyMenu(false)}
                    className={cn(
                      "block px-5 py-3.5 text-sm hover:bg-[#faf6ee] transition-colors border-b border-gray-50 last:border-0",
                      pathname === link.href && "text-[#a3803f] font-semibold bg-[#faf6ee]"
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-6">
          <Link href="/cart" className="relative text-white/80 hover:text-white transition-colors">
            <ShoppingCart size={20} strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#D4AF7A] text-[#0e0d0b] text-[10px] h-4 min-w-4 px-1 rounded-full font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          {!user ? (
            <Link
              href="/login"
              className="border border-[#D4AF7A]/60 text-[#D4AF7A] px-4 py-1.5 rounded-full text-[12px] tracking-wide font-medium hover:bg-[#D4AF7A] hover:text-[#0e0d0b] transition-colors"
            >
              Login
            </Link>
          ) : (
            <div className="relative" ref={userDropdownRef}>
              <button
                onClick={() => setOpenUserMenu(v => !v)}
                className="flex items-center gap-2 border border-white/15 px-3 py-1.5 rounded-full text-[12px] text-white/80 hover:border-white/30 transition-colors"
              >
                <User size={14} strokeWidth={1.5} />
                <span className="max-w-[100px] truncate">{user.email}</span>
                <ChevronDown className={cn("h-3 w-3 transition-transform duration-200", openUserMenu && "rotate-180")} />
              </button>

              {openUserMenu && (
                <div className="absolute right-0 mt-3 w-48 bg-white text-gray-900 rounded-lg shadow-2xl border border-black/5 overflow-hidden z-50">
                  <Link href="/dashboard" onClick={() => setOpenUserMenu(false)}
                    className="block px-5 py-3.5 text-sm hover:bg-[#faf6ee] transition-colors border-b border-gray-50"
                  >
                    Dashboard
                  </Link>
                  <Link href="/my-orders" onClick={() => setOpenUserMenu(false)}
                    className="block px-5 py-3.5 text-sm hover:bg-[#faf6ee] transition-colors border-b border-gray-50"
                  >
                    My Orders
                  </Link>
                  <button onClick={logout}
                    className="w-full text-left px-5 py-3.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}

          <button className="md:hidden text-white" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      {menuOpen && (
        <div className="md:hidden bg-[#141210] border-t border-white/5 px-4 py-4 space-y-1">
          {[
            { href: "/",        label: "Home"     },
            { href: "/products",label: "Shop"     },
            { href: "/about",   label: "About Us" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "block px-3 py-3 rounded-lg text-sm tracking-wide text-white/70 hover:bg-white/5 transition-colors",
                pathname === link.href && "text-[#D4AF7A] bg-white/5"
              )}
            >
              {link.label}
            </Link>
          ))}

          <div>
            <button
              onClick={() => setMobilePolicyOpen(v => !v)}
              className="w-full flex items-center justify-between px-3 py-3 rounded-lg text-sm tracking-wide text-white/70 hover:bg-white/5 transition-colors"
            >
              <span className={isPolicyActive ? "text-[#D4AF7A]" : ""}>Policies</span>
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", mobilePolicyOpen && "rotate-180")} />
            </button>
            {mobilePolicyOpen && (
              <div className="ml-4 mt-1 border-l border-white/10 pl-3 space-y-1">
                {policyLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => { setMenuOpen(false); setMobilePolicyOpen(false) }}
                    className={cn(
                      "block px-3 py-2 rounded-lg text-sm text-white/60 hover:bg-white/5 transition-colors",
                      pathname === link.href && "text-[#D4AF7A]"
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}