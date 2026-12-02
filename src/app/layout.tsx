import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Pokeca Value & Deck Hub | ポケカ高額取引ランキング × 最強デッキ構築予算',
    template: '%s | Pokeca Value & Deck Hub',
  },
  description:
    'ポケモンカードの3軸価格相場（販売最安・フリマ成約・買取最高）と鑑定グレード比較、環境最強デッキの最安構築予算・所持差分シミュレーターを統合したハイブリッド情報サイト。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="min-h-screen antialiased">
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
