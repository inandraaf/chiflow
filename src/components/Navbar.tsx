'use client'

import Image from 'next/image'
import Link from 'next/link'

export function Navbar() {
  return (
    <nav className="w-full bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2">
            <Image src="/images/logo-chiflow-2.png" alt="Chiflow" width={32} height={32} />
            <span className="text-xl font-bold text-gray-900">Chiflow</span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <a href="/dashboard" className="text-gray-600 hover:text-blue-600 font-medium">
              Dashboard
            </a>
          </div>
        </div>
      </div>
    </nav>
  )
}
