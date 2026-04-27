'use client';

import AuthSidebar from './components/AuthSidebar';
import { LocaleProvider } from '../contexts/LocaleContext';
import { usePageTitle } from '@/hooks/usePageTitle';

function AuthLayoutInner({ children }: { children: React.ReactNode }) {
  usePageTitle();
  return <>{children}</>;
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider>
      <AuthLayoutInner>
        <div className="min-h-screen bg-white" dir="rtl">
          <div className="flex min-h-screen flex-row-reverse">
            {/* Left Side - Sidebar with Image */}
            <AuthSidebar />

            {/* Right Side - Content */}
            <div className="flex-1 flex flex-col">
              {/* Main Content */}
              <main className="flex-1 flex items-center justify-center p-6 lg:p-12">
                <div className="w-full max-w-[60%]">
                  {children}
                </div>
              </main>
            </div>
          </div>
        </div>
      </AuthLayoutInner>
    </LocaleProvider>
  );
}
