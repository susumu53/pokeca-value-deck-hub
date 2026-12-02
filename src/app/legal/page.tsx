import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '免責事項・利用規約・データ透明性ポリシー',
  description:
    'Pokeca Value & Deck Hubにおける著作権遵守（カード画像非転載）、景品表示法（ステマ規制）表記、オンラインオリパ非掲載方針、およびデモデータの仕様について。',
};

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-black text-slate-900">
          免責事項・法務コンプライアンス・データ透明性ポリシー
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          当サイト「Pokeca Value &amp; Deck Hub」は、権利者の知的財産権・各種プラットフォームの利用規約・関連法令（著作権法・景品表示法・古物営業法）を遵守して設計・運営されています。
        </p>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-base font-extrabold text-slate-900">
              1. 非公式ファンサイト表記およびカード画像非転載方針
            </h2>
            <p className="mt-1.5">
              当サイトは非公式の情報サイトであり、株式会社ポケモン・株式会社クリーチャーズ・株式会社ゲームフリーク等とは一切関係ありません。公式サイトの利用規約を尊重し、カード画像・ロゴ・公式著作物の無断転載および画像直リンクは一切行いません。カードのビジュアル確認が必要な場合は、公式トレーナーズウェブサイト検索ページへのテキストリンクをご案内しています。
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-slate-900">
              2. 価格データの取り扱いとスクレイピング防止
            </h2>
            <p className="mt-1.5">
              当サイトの価格指標は「ショップ在庫最安値」「フリマ成約中央値」「店舗買取最高額」の3軸を分離して統計表示することを目的としており、フリマアプリ等の出品者写真や商品説明文の無断転載は行いません。本番データ運用時は各ECモールAPIおよび提携カードショップの正規連携（許諾CSV/API）を通じてデータ取得を行います。
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-slate-900">
              3. 景品表示法（ステマ規制）および広告掲載基準
            </h2>
            <p className="mt-1.5">
              当サイトはアフィリエイトプログラム（宅配買取・EC物販等）を利用しているため、全ページのファーストビューおよび該当導線に明確な「PR・広告」表記を行っています。なお、改正景品表示法や消費者保護の観点からリスクの高いオンラインオリパ案件は掲載対象から除外しています。
            </p>
          </section>

          <section>
            <h2 className="text-base font-extrabold text-slate-900">
              4. 古物営業法に関するスタンス
            </h2>
            <p className="mt-1.5">
              当サイト運営者は中古トレーディングカードの買い取り・販売・委託仲介を直接行わず、純粋な相場比較・デッキ構築コスト計算・外部提携サービスへの情報案内のみを提供します。
            </p>
          </section>

          <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <h2 className="text-base font-extrabold text-amber-950">
              5. 現在のMVPプロトタイプデータについて（ダミーデータ明示）
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-900">
              現在公開しているGitHub Pages版（MVPプロトタイプ）の価格・在庫数・入賞シェア数値は、システム設計およびUI/UX検証用のサンプルデータ（コード内 <code>// DUMMY DATA</code> 明記）です。実際の売買・買取申込の際は、必ず各提携ショップ・公式マーケットプレイスの最新表示価格をご確認ください。
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
