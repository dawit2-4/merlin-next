"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search, Menu, X } from "lucide-react";
import { Logo } from "../shared/Logo";

interface NavbarProps {
  onLoginClick?: () => void;
  onCreateAccountClick?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onLoginClick,
  onCreateAccountClick,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <div className="flex-shrink-0">
            <Logo />
          </div>

          {/* Center Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <Link
              href="#home"
              className="text-slate-900 font-semibold relative py-2 after:content-[''] after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:w-5 after:h-0.5 after:bg-brand-orange after:rounded-full"
            >
              Home
            </Link>
            <Link href="#about" className="hover:text-primary-hover transition-colors">
              About
            </Link>
            <Link href="#features" className="hover:text-primary-hover transition-colors">
              Features
            </Link>
            <Link href="#how-it-works" className="hover:text-primary-hover transition-colors">
              How It Works
            </Link>
            <Link href="#support" className="hover:text-primary-hover transition-colors">
              Support
            </Link>
            <Link href="/courses" className="hover:text-primary-hover transition-colors">
              Courses
            </Link>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Search Trigger */}
            <button
              type="button"
              aria-label="Search"
              className="p-2 text-slate-500 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Log In Button */}
            <button
              type="button"
              onClick={onLoginClick}
              className="px-6 py-2.5 rounded-full border border-slate-300 text-slate-800 text-sm font-medium hover:border-slate-400 hover:bg-slate-50 transition-all cursor-pointer"
            >
              Log In
            </button>

            {/* Create Account Button */}
            <button
              type="button"
              onClick={onCreateAccountClick}
              className="px-6 py-2.5 rounded-full bg-brand-orange text-on-primary text-sm font-medium hover:bg-brand-orange-hover hover:text-on-primary-hover shadow-button hover:shadow-orange-200 transition-all active:scale-[0.98] cursor-pointer"
            >
              Create Account
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              type="button"
              aria-label="Search"
              className="p-2 text-slate-600 rounded-full hover:bg-slate-100"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 rounded-lg hover:bg-slate-100 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-100 bg-white px-4 pt-2 pb-6 space-y-3">
          <Link
            href="#home"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-semibold text-primary-hover rounded-md"
          >
            Home
          </Link>
          <Link
            href="#about"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-slate-700 hover:text-primary-hover rounded-md"
          >
            About
          </Link>
          <Link
            href="#features"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-slate-700 hover:text-primary-hover rounded-md"
          >
            Features
          </Link>
          <Link
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-slate-700 hover:text-primary-hover rounded-md"
          >
            How It Works
          </Link>
          <Link
            href="#support"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 text-base font-medium text-slate-700 hover:text-primary-hover rounded-md"
          >
            Support
          </Link>

          <div className="pt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onLoginClick?.();
              }}
              className="w-full text-center py-2.5 rounded-full border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 cursor-pointer"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onCreateAccountClick?.();
              }}
              className="w-full text-center py-2.5 rounded-full bg-brand-orange text-on-primary text-sm font-medium hover:bg-brand-orange-hover hover:text-on-primary-hover shadow-button cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
