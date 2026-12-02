import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h2 className="text-sm font-bold text-white">Pokeca Value &amp; Deck Hub</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              ポケモンカードの「3軸相場・鑑定グレード別価値」と「大会環境デッキの実質最安構築予算・所持差分」を単一データベースで統合した比較・分析ツールです。
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">主要コンテンツ</h2>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <Link href="/ranking" className="hover:text-white">
                  高額取引・高騰ランキング（未鑑定 / PSA10 / ARS10+）
                </Link>
              </li>
              <li>
                <Link href="/decks" className="hover:text-white">
                  環境最強デッキTier表 ＆ 最安構築費用比較
                </Link>
              </li>
              <li>
                <Link href="/calculator" className="hover:text-white">
                  カスタムデッキ構築コスト＆所持差分シミュレーター
                </Link>
              </li>
              <li>
                <Link href="/legal" className="hover:text-white">
                  免責事項・利用規約・データ透明性ポリシー
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">著作権・権利表記に関する方針</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              当サイトは個人・研究目的で構築された非公式ファンサイトであり、株式会社ポケモン・株式会社クリーチャーズ・株式会社ゲームフリーク等とは一切関係ありません。公式カード画像の無断転載・直リンクは一切行わず、テキストリンクのみで案内しています。
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-6 text-[11px] text-slate-500">
          <span>
            © 2026 Pokeca Value &amp; Deck Hub (Unofficial Fan Site / MVP Prototype with Demo Data)
          </span>
          <a
            href="https://webservice.rakuten.co.jp/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-white hover:underline"
          >
            Supported by Rakuten Developers
          </a>
        </div>
      </div>
    </footer>
  );
}
