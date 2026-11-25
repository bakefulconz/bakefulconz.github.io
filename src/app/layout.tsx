import { SocialIcon } from "react-social-icons";
import 'react-social-icons/facebook';
import 'react-social-icons/instagram';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="w-screen md:max-w-[1024px] max-w-[800px] text-center ml-auto mr-auto p-2">
      <a href="/" className="ml-auto mr-auto">
        <img src="/banner-image.svg" className="ml-auto mr-auto" width="230" height="230" alt="Bakeful logo" />
      </a>
      <div className="flex md:text-lg text-base font-bold flex-wrap">
        <a href="/" className="w-1/4 md:w-1/6">Home</a>
        <a href="/#products" className="w-1/4 md:w-1/6">Products</a>
        <a href="/#faq" className="w-1/4 md:w-1/6">FAQ</a>
        <a href="/#contact" className="w-1/4 md:w-1/6">Contact</a>
        <a href="/custom/" className="w-1/2 md:w-1/6">Custom</a>
        <a href="/about/" className="w-1/2 md:w-1/6">About</a>
      </div>
      <div className="max-w-[800px] ml-auto mr-auto">
        {children}
      </div>
      <img src="/divider.svg" className="ml-auto mr-auto mt-5 mb-5" width="800" height="150" alt="Divider" />
      <div className="mb-5">
        <SocialIcon url="https://www.instagram.com/bakeful.nz" />
        &nbsp;
        <SocialIcon url="https://www.facebook.com/profile.php?id=61572596709689" />
        <br /><br />
        Copyright © {new Date().getFullYear()} Bakeful
      </div>
    </main>
  );
}
