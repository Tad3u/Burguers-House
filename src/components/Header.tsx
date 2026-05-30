// components/Header.tsx
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { createClient } from "@/utils/supabase/client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { toast, Toaster } from "react-hot-toast";

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const [pendingCount, setPendingCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [cartItemsCount, setCartItemsCount] = useState(0);

  // Carregar contagem de pendências (para admin)
  useEffect(() => {
    if (isAdmin) {
      loadPendingCount();

      const subscription = supabase
        .channel("pending_count")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "orders",
            filter: "confirmed_by_admin=eq.false",
          },
          () => loadPendingCount(),
        )
        .subscribe();

      return () => subscription.unsubscribe();
    }
  }, [isAdmin]);

  // Carregar itens do carrinho
  useEffect(() => {
    if (user) {
      loadCartCount();

      const subscription = supabase
        .channel("cart_count")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "carts",
            filter: `user_id=eq.${user.id}`,
          },
          () => loadCartCount(),
        )
        .subscribe();

      return () => subscription.unsubscribe();
    }
  }, [user]);

  const loadPendingCount = async () => {
    const { count } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("confirmed_by_admin", false)
      .neq("status", "Cancelado");

    setPendingCount(count || 0);
  };

  const loadCartCount = async () => {
    if (!user?.id) return;

    const { data } = await supabase
      .from("carts")
      .select("items")
      .eq("user_id", user.id)
      .single();

    if (data?.items && Array.isArray(data.items)) {
      const count = data.items.reduce((sum, item) => sum + item.quantity, 0);
      setCartItemsCount(count);
    } else {
      setCartItemsCount(0);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logout realizado com sucesso!", {
        duration: 2000,
        position: "top-center",
        icon: "👋",
      });
      router.push("/login");
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
      toast.error("Erro ao fazer logout");
    }
  };

  const handleLogin = () => {
    router.push("/login");
  };

  const getInitials = (email: string) => {
    return email?.charAt(0).toUpperCase() || "U";
  };

  // Verificar se está na página de login/registro
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (isAuthPage) {
    return null; // Não mostrar header nas páginas de autenticação
  }

  return (
    <>
      <Toaster />
      <header className="bg-gradient-to-r from-orange-600 to-orange-500 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <span className="text-2xl transition-transform group-hover:scale-110">
                🍔
              </span>
              <span className="text-xl font-bold text-white">
                Burguer's House
              </span>
            </Link>

            {/* Navegação Desktop */}
            <div className="hidden md:flex items-center gap-6">
              {user ? (
                <>
                  {/* Links para usuário logado */}
                  <Link
                    href="/products"
                    className="text-white hover:text-orange-100 transition-colors flex items-center gap-1"
                  >
                    <span>🍽️</span> Cardápio
                  </Link>
                  <Link
                    href="/orders"
                    className="text-white hover:text-orange-100 transition-colors flex items-center gap-1"
                  >
                    <span>📦</span> Meus Pedidos
                  </Link>
                  <Link
                    href="/cart"
                    className="text-white hover:text-orange-100 transition-colors flex items-center gap-1 relative"
                  >
                    <span>🛒</span> Carrinho
                    {cartItemsCount > 0 && (
                      <span className="absolute -top-2 -right-4 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                        {cartItemsCount}
                      </span>
                    )}
                  </Link>
                  // src/components/Header.jsx (adicione no header)
                  {!user && (
                    <button
                      onClick={handleGoogleLogin}
                      className="bg-white text-gray-700 hover:bg-gray-50 px-3 py-1 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      Google
                    </button>
                  )}
                  {/* Botão Admin */}
                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="bg-purple-700 hover:bg-purple-800 text-white px-3 py-1 rounded-lg transition-colors flex items-center gap-1 relative"
                    >
                      <span>👑</span> Admin
                      {pendingCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                          {pendingCount}
                        </span>
                      )}
                    </Link>
                  )}
                  {/* Menu do Usuário */}
                  <div className="relative">
                    <button
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      className="flex items-center gap-2 bg-white/20 hover:bg-white/30 rounded-full px-3 py-1.5 transition-colors"
                    >
                      <div className="w-8 h-8 bg-orange-700 rounded-full flex items-center justify-center text-white font-bold">
                        {getInitials(user.email || "U")}
                      </div>
                      <span className="text-white text-sm max-w-[100px] truncate">
                        {user.user_metadata?.name || user.email?.split("@")[0]}
                      </span>
                      <svg
                        className={`w-4 h-4 text-white transition-transform ${showUserMenu ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>

                    {/* Dropdown Menu */}
                    {showUserMenu && (
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl py-2 z-50 animate-slideDown">
                        <div className="px-4 py-3 border-b">
                          <p className="text-sm font-semibold text-gray-900">
                            {user.user_metadata?.name || "Usuário"}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {user.email}
                          </p>
                        </div>

                        <Link
                          href="/profile"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <span>👤</span> Meu Perfil
                        </Link>

                        <Link
                          href="/orders"
                          className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                          <span>📦</span> Meus Pedidos
                        </Link>

                        <hr className="my-1" />

                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <span>🚪</span> Sair
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Botões para usuário não logado */}
                  <Link
                    href="/products"
                    className="text-white hover:text-orange-100 transition-colors flex items-center gap-1"
                  >
                    <span>🍽️</span> Cardápio
                  </Link>

                  <button
                    onClick={handleLogin}
                    className="bg-white text-orange-600 hover:bg-orange-50 px-4 py-2 rounded-lg transition-all font-semibold flex items-center gap-2"
                  >
                    <span>🔐</span> Entrar
                  </button>

                  <Link
                    href="/register"
                    className="bg-orange-700 text-white hover:bg-orange-800 px-4 py-2 rounded-lg transition-all font-semibold flex items-center gap-2"
                  >
                    <span>📝</span> Cadastrar
                  </Link>
                </>
              )}
            </div>

            {/* Menu Mobile */}
            <div className="md:hidden">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="text-white p-2"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Menu Mobile Dropdown */}
        {showUserMenu && (
          <div className="md:hidden bg-orange-600 border-t border-orange-700">
            <div className="px-4 py-3 space-y-2">
              {user ? (
                <>
                  <div className="py-2 border-b border-orange-700">
                    <p className="text-white font-semibold">
                      {user.user_metadata?.name || "Usuário"}
                    </p>
                    <p className="text-orange-100 text-sm">{user.email}</p>
                  </div>

                  <Link
                    href="/products"
                    className="block text-white py-2 hover:bg-orange-700 rounded px-2"
                  >
                    🍽️ Cardápio
                  </Link>

                  <Link
                    href="/orders"
                    className="block text-white py-2 hover:bg-orange-700 rounded px-2"
                  >
                    📦 Meus Pedidos
                  </Link>

                  <Link
                    href="/cart"
                    className="block text-white py-2 hover:bg-orange-700 rounded px-2 relative"
                  >
                    🛒 Carrinho
                    {cartItemsCount > 0 && (
                      <span className="ml-2 bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                        {cartItemsCount}
                      </span>
                    )}
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="block text-white py-2 hover:bg-orange-700 rounded px-2"
                    >
                      👑 Admin
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="w-full text-left text-white py-2 hover:bg-red-600 rounded px-2 mt-2"
                  >
                    🚪 Sair
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/products"
                    className="block text-white py-2 hover:bg-orange-700 rounded px-2"
                  >
                    🍽️ Cardápio
                  </Link>
                  // Adicione este link no dropdown do usuário (dentro de
                  components/Header.tsx)
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <span>👤</span> Meu Perfil
                  </Link>
                  <button
                    onClick={handleLogin}
                    className="w-full text-left text-white py-2 hover:bg-orange-700 rounded px-2"
                  >
                    🔐 Entrar
                  </button>
                  <Link
                    href="/register"
                    className="block text-white py-2 hover:bg-orange-700 rounded px-2"
                  >
                    📝 Cadastrar
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <style jsx>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slideDown {
          animation: slideDown 0.2s ease-out;
        }
      `}</style>
    </>
  );
}
