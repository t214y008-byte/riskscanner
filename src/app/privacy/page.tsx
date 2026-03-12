import type { Metadata } from "next";
import { C } from "@/lib/constants";
import StaticLayout, { H, P, Ul } from "@/components/StaticLayout";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
  description: "RISK SCANNERのプライバシーポリシーです。個人情報の取り扱いについて記載しています。",
};

export default function PrivacyPage() {
  return (
    <StaticLayout title="プライバシーポリシー">
      <P>RISK SCANNER（以下「本サービス」）は、ユーザーのプライバシーを尊重し、個人情報の保護に努めます。本ポリシーでは、本サービスにおける情報の取り扱いについて説明します。</P>

      <H>収集する情報</H>
      <P>本サービスは会員登録を必要とせず、氏名・メールアドレス等の個人情報を直接収集しません。ただし、以下の情報を収集する場合があります。</P>
      <Ul items={[
        "入力されたURL（スキャン処理のためにのみ使用）",
        "ブラウザ種別・OS・画面解像度等の技術情報（アクセス解析目的）",
        "IPアドレス（不正利用の防止目的）",
        "Cookieおよびローカルストレージに保存されるスキャン履歴・利用回数（端末内にのみ保存）",
      ]} />

      <H>情報の利用目的</H>
      <Ul items={[
        "サービスの提供・運営・改善",
        "不正利用の検知・防止",
        "利用状況の統計的な分析",
      ]} />

      <H>第三者へのデータ送信</H>
      <P>スキャン処理に際して、入力されたURLは以下の外部サービスに送信されます。</P>
      <Ul items={[
        "Anthropic（Claude AI API）: AI分析・Web検索のため",
        "RDAP（rdap.org / rdap.jprs.jp）: ドメイン登録情報の取得のため",
        "ip-api.com: サーバー位置情報の取得のため",
      ]} />
      <P>これら以外の第三者にユーザーの情報を販売・提供することはありません。</P>

      <H>Cookieおよびストレージ</H>
      <P>本サービスはブラウザのローカルストレージを使用して、スキャン結果のキャッシュ・当日の利用回数を端末内に保存します。これらはいつでもブラウザの設定から削除できます。広告目的のCookieは使用しません。</P>

      <H>アクセス解析</H>
      <P>本サービスはGoogle Analytics等のアクセス解析ツールを使用する場合があります。解析ツールはCookieを使用して匿名のトラフィックデータを収集しますが、個人を特定する情報は収集しません。</P>

      <H>プライバシーポリシーの変更</H>
      <P>本ポリシーは予告なく変更される場合があります。重要な変更がある場合はサービス内でお知らせします。</P>

      <P style={{ color: C.muted, fontSize: 12 }}>最終更新: 2026年3月</P>
    </StaticLayout>
  );
}
