'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  Factory,
  Pill,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Thermometer,
  UploadCloud
} from 'lucide-react';
import { getStoredDrugs, Drug as MedicineProduct } from '@/lib/storage';
import type { CartItem } from '@/lib/storage';

const WHOLESALE_DISCOUNT = 0.15;
const CART_STORAGE_KEY = 'dawa2u_cart_v1';
const CATALOGUE_CACHE_KEY = 'dawa2u_catalogue_v1';
const formatKsh = (n: number) => `KSh ${Math.round(n).toLocaleString('en-KE')}`;

export default function ProductDetailClient() {
  const params = useParams<{ id: string }>();
  const productId = decodeURIComponent(params?.id ?? '');

  const [catalogue, setCatalogue] = useState<MedicineProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [accountMode, setAccountMode] = useState<'b2c' | 'b2b'>('b2c');
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let cancelled = false;

    // Show cached products instantly if we have them
    try {
      const cached = sessionStorage.getItem(CATALOGUE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCatalogue(parsed);
          setLoading(false);
        }
      }
    } catch {
      // ignore cache read errors
    }

    // Refresh from Firebase in the background
    async function loadDrugs() {
      try {
        const drugs = await getStoredDrugs();
        if (cancelled) return;
        setCatalogue(drugs);
        try {
          sessionStorage.setItem(CATALOGUE_CACHE_KEY, JSON.stringify(drugs));
        } catch {
          // ignore cache write errors
        }
      } catch (err) {
        console.error('Failed to load products:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadDrugs();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed: CartItem[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setCartCount(parsed.reduce((sum, item) => sum + item.quantity, 0));
        }
      }
    } catch (err) {
      console.error('Failed to read cart from localStorage:', err);
    }
  }, []);

  const product = useMemo(
    () => catalogue.find((item, index) => (item.id || String(index)) === productId) ?? null,
    [catalogue, productId]
  );

  const otherProducts = useMemo(() => {
    if (!product) return catalogue.slice(0, 4);
    const remaining = catalogue.filter(
      (item, index) => (item.id || String(index)) !== productId
    );
    const sameCategory = remaining.filter((item) => item.category === product.category);
    const differentCategory = remaining.filter((item) => item.category !== product.category);
    return [...sameCategory, ...differentCategory].slice(0, 4);
  }, [catalogue, product, productId]);

  const unitPrice = (p: MedicineProduct) =>
    accountMode === 'b2b' ? p.priceKsh * (1 - WHOLESALE_DISCOUNT) : p.priceKsh;

  const handleAddToBasket = () => {
    if (!product || !product.inStock) return;

    if (product.prescriptionRequired) {
      setFeedback(
        'This medicine requires a prescription. Return to the catalogue and click Upload Rx to submit your prescription for pharmacist review.'
      );
      return;
    }

    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      const currentCart: CartItem[] = saved ? JSON.parse(saved) : [];
      const existingIndex = currentCart.findIndex(
        (i) => i.product.id === product.id && i.product.name === product.name && !i.pendingVerification
      );

      let updatedCart: CartItem[];
      if (existingIndex > -1) {
        updatedCart = currentCart.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + quantity } : item
        );
      } else {
        updatedCart = [
          ...currentCart,
          { product, quantity, pendingVerification: false }
        ];
      }

      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(updatedCart));
      setCartCount(updatedCart.reduce((sum, item) => sum + item.quantity, 0));
      setFeedback(
        `Added ${quantity} × ${product.name} (${formatKsh(unitPrice(product) * quantity)}) to your basket.`
      );
    } catch (err) {
      console.error('Failed to update cart in localStorage:', err);
      setFeedback('Could not update basket right now.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm font-semibold text-slate-600">
        Loading product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Pill className="w-10 h-10 text-slate-300" />
        <h1 className="text-xl font-black text-[#002040]">Product not found</h1>
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-[#007838] hover:bg-[#005828] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Catalogue
        </Link>
      </div>
    );
  }

  const usageText =
    product.usageDirections ||
    (product.prescriptionRequired
      ? 'Dispensed only after pharmacist verification of a valid prescription. Follow your prescriber’s instructions.'
      : 'Use as directed on the label or consult a registered pharmacist before use.');

  const storageText =
    product.storageInfo ||
    'Store in a cool, dry place away from direct heat and sunlight. Handled under FEFO batch control.';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      <div className="bg-[#007838] text-white text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <span className="font-semibold">
            PPB Registered: Dawa To You · Reg No: PPB/ONLINE/2026
          </span>
          <span className="hidden sm:flex items-center">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> FEFO Batch Monitored
          </span>
        </div>
      </div>

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#002040] hover:text-[#007838] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Catalogue</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setAccountMode('b2c')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  accountMode === 'b2c' ? 'bg-white text-[#002040] shadow-sm' : 'text-slate-600'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#007838]" />
                <span>Retail</span>
              </button>
              <button
                type="button"
                onClick={() => setAccountMode('b2b')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  accountMode === 'b2b' ? 'bg-white text-[#002040] shadow-sm' : 'text-slate-600'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Wholesale</span>
              </button>
            </div>

            <Link
              href="/"
              aria-label="Basket count"
              className="relative p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              <ShoppingCart className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 bg-[#007838] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-14">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-emerald-50/60 rounded-2xl min-h-[280px] sm:min-h-[360px] flex items-center justify-center relative p-6">
            <span
              className={`absolute top-4 left-4 text-[11px] font-black px-2.5 py-1 rounded-full ${
                product.prescriptionRequired
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-[#007838]'
              }`}
            >
              {product.prescriptionRequired ? 'Prescription Required' : 'Over-the-Counter (OTC)'}
            </span>

            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="max-h-72 max-w-full object-contain"
              />
            ) : (
              <Pill className="w-20 h-20 text-[#007838]/60" />
            )}
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wider font-bold text-[#007838]">
                  {product.category}
                </p>
                <h1 className="text-2xl sm:text-3xl font-black text-[#002040] mt-1">
                  {product.name}
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  <span className="font-semibold text-slate-800">Active Ingredient:</span>{' '}
                  {product.activeIngredient}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Strength</p>
                  <p className="text-xs font-bold text-[#002040] mt-0.5">
                    {product.strength || 'Standard'}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Dosage Form</p>
                  <p className="text-xs font-bold text-[#002040] mt-0.5">
                    {product.form || 'Standard'}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Pack Size</p>
                  <p className="text-xs font-bold text-[#002040] mt-0.5">
                    {product.packSize || 'Standard Pack'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1 text-xs">
                <div className="flex gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <ClipboardList className="w-4 h-4 text-[#007838] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#002040]">Usage &amp; Administration</p>
                    <p className="text-slate-600 mt-0.5">{usageText}</p>
                  </div>
                </div>

                <div className="flex gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <Thermometer className="w-4 h-4 text-[#007838] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#002040]">Storage &amp; Handling</p>
                    <p className="text-slate-600 mt-0.5">{storageText}</p>
                  </div>
                </div>

                {product.manufacturer && (
                  <div className="flex gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <Factory className="w-4 h-4 text-[#007838] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[#002040]">Manufacturer / Brand</p>
                      <p className="text-slate-600 mt-0.5">{product.manufacturer}</p>
                    </div>
                  </div>
                )}

                {product.warningText && (
                  <div className="flex gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{product.warningText}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-2xl sm:text-3xl font-black text-[#002040]">
                    {formatKsh(unitPrice(product))}
                  </p>
                  {accountMode === 'b2b' && (
                    <p className="text-xs text-slate-400 line-through">
                      Retail: {formatKsh(product.priceKsh)} ({WHOLESALE_DISCOUNT * 100}% off)
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    product.inStock
                      ? 'bg-emerald-50 text-[#007838]'
                      : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {product.inStock ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>

              {!product.prescriptionRequired && product.inStock && (
                <div className="flex items-center gap-3">
                  <label htmlFor="qty" className="text-xs font-bold text-slate-700">
                    Quantity:
                  </label>
                  <input
                    id="qty"
                    type="number"
                    min={1}
                    max={99}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-center"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleAddToBasket}
                disabled={!product.inStock}
                className={`w-full py-3 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm ${
                  !product.inStock
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : product.prescriptionRequired
                      ? 'bg-amber-500 hover:bg-amber-600 text-white'
                      : 'bg-[#007838] hover:bg-[#005828] text-white'
                }`}
              >
                {product.prescriptionRequired ? (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>Prescription Required</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Basket</span>
                  </>
                )}
              </button>

              {feedback && (
                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold rounded-xl p-3">
                  <CheckCircle2 className="w-4 h-4 text-[#007838] shrink-0" />
                  <span>{feedback}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {otherProducts.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-[#002040]">Other Products</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  More products from {product.category} and the rest of the catalogue
                </p>
              </div>
              <Link href="/" className="text-xs font-bold text-[#007838] hover:underline">
                Back to full catalogue →
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {otherProducts.map((item, idx) => {
                const slug = encodeURIComponent(item.id || String(idx));
                return (
                  <Link
                    key={item.id || idx}
                    href={`/products/${slug}`}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-[#007838] shadow-sm hover:shadow-md transition flex flex-col overflow-hidden"
                  >
                    <div className="h-36 bg-emerald-50/60 flex items-center justify-center p-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <Pill className="w-10 h-10 text-[#007838]/60" />
                      )}
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-slate-400 truncate">
                          {item.category}
                        </p>
                        <h3 className="font-extrabold text-[#002040] text-sm line-clamp-1">
                          {item.name}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {item.activeIngredient}
                        </p>
                      </div>
                      <p className="text-sm font-black text-[#002040] pt-1">
                        {formatKsh(unitPrice(item))}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}