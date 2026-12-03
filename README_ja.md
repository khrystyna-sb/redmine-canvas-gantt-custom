<div align="center">

# Redmine Canvas Gantt

Canvas Gantt Custom `0.20.0-custom.2` は、Redmine 6.0、6.1、7.0 向けのガントチャートプラグインを拡張したものです。上流のコミット `b272f91` をベースとしています。リンク先の公開マニュアルは上流版を対象としています。[カスタム版のコミット `26b3238`](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/commit/26b32385796098f05314f86ce40f68a734e31715)

[日本語マニュアル](https://tiohsa.github.io/redmine_canvas_gantt/ja/) · [English user manual](https://tiohsa.github.io/redmine_canvas_gantt/en/) · [開発者向けガイド](spa/README_ja.md)

詳しい機能、導入、管理手順はマニュアルのナビゲーションから確認できます。

[![License](https://img.shields.io/github/license/tiohsa/redmine_canvas_gantt)](LICENSE)
[![Redmine](https://img.shields.io/badge/Redmine-6.0%20%7C%206.1%20%7C%207.0-red)](#必要環境)
[![Ruby](https://img.shields.io/badge/Ruby-Redmine公式要件に準拠-cc342d)](#必要環境)

[Redmine プラグインディレクトリ](https://www.redmine.org/plugins/redmine_canvas_gantt) · [上流版のリリース](https://github.com/tiohsa/redmine_canvas_gantt/releases) · [上流版の Issue](https://github.com/tiohsa/redmine_canvas_gantt/issues) · [Український README](README.md)

</div>

## このプラグインを選ぶ理由

Canvas Gantt は、Redmine のチケット、権限、保存済みクエリを利用しながら、滑らかなタイムライン表示と日程編集を提供します。

## 主なメリット

- **高速:** Canvas 描画により、スクロールやズームを滑らかに操作できます。
- **対話的:** チャート上で日程、依存関係、親子関係、チケット項目を編集できます。
- **影響を抑えた導入:** DB マイグレーションは不要です。アンインストールタスクでプラグイン設定と保存済みベースラインを削除できます。
- **互換性:** Redmine 6.0、6.1、7.0 系列を対象にしています。

## 概要

チケット一覧とタイムラインを並べて、プロジェクトの日程を確認・編集できます。

## 主な特徴

- 日程とチケット項目を編集し、未保存変更を管理できます。
- 親子関係と依存関係を管理し、フィルターや保存済みクエリで表示を絞り込んで共有できます。
- ベースラインで日程を比較し、ワークロードを確認したり、作業時間タイマーで作業を計測したりできます。
- チャートの表示を調整し、PNG または CSV に出力できます。

## カスタム機能

- **ステータスの色分け**では、カスタムステータスを含む各ステータスの色を変更できます。完了部分は緑で、進捗率が 100% の場合もステータスの色がバーの上端に表示されます。両方の PNG 出力にも反映されます。
- **リリース期限**を表示するには、**Ver. → バージョンヘッダーを表示**を有効にします。青いひし形と日付から Redmine のバージョン詳細を開けます。管理権限があれば **編集**で期限を変更できます。緑の範囲はチケットと子チケットの日程を示し、バージョンの行を折りたたんでも期限が表示されます。

設定はブラウザーに保存されます。バージョンごとの変更は[変更履歴](CHANGELOG.md)を参照してください。

## デモ

![Canvas Gantt のデモ: 日程編集と依存関係の作成](./docs/demo-current.gif)

[日程編集](./website/public/videos/schedule-edit.mp4)と[依存関係の作成](./website/public/videos/dependency-create.mp4)の動画もあります。

## 必要環境

- Redmine 6.0、6.1、7.0 と、その Redmine 版がサポートする Ruby
- Redmine REST API と、デスクトップ版 Google Chrome または Microsoft Edge
- SPA をソースからビルドするには Node.js 20.19 以降の 20 系、または 22.12 以降が必要です。同梱済みアセットで通常運用する場合は不要です。

<a id="対応ブラウザ"></a>

### 動作確認環境

デスクトップ版 Google Chrome および Microsoft Edge で動作確認しています。その他のブラウザーは未検証です。

### セキュリティと影響

DB マイグレーションは不要です。チャートの表示には `view_canvas_gantt`、ベースライン保存には `manage_canvas_gantt_baseline` が必要です。チケット操作には、対象チケットのプロジェクトにおける Redmine 標準権限が適用されます。プラグイン削除前にアンインストールタスクを実行してください。このタスクは保存済みベースラインを含むプラグイン設定行全体を削除します。

## インストール

1. Redmine を停止して DB をバックアップし、既存のプラグインのディレクトリを `plugins/` の外に退避します。
2. Redmine のルートで、ビルド済みアセットを含む `custom` ブランチをクローンします。

   ```sh
   git clone --branch custom --single-branch \
     https://github.com/khrystyna-sb/redmine-canvas-gantt-custom.git \
     plugins/redmine_canvas_gantt
   ```

3. Redmine を再起動し、管理画面のプラグイン一覧でバージョンを確認します。REST API とプロジェクトの Canvas Gantt モジュールを有効にし、利用ロールに `view_canvas_gantt` を付与します。

### アップグレード

デプロイで `preview/status-palette` を使用している場合は、取得元を `custom` に切り替えます。手動で既存の `custom` を更新する場合は、Redmine を停止して DB をバックアップし、現在のコミット SHA を控えます。取得元、ブランチ、作業ツリーを確認し、変更がなければ `git -C plugins/redmine_canvas_gantt pull --ff-only` を実行します。

再起動後、検証環境でステータスの色とリリース期限のリンクを確認します。Redmine `6.0.6`、`6.1.2`、`7.0.0` の互換性チェックは通過しています。[GitHub Actions の結果](https://github.com/khrystyna-sb/redmine-canvas-gantt-custom/actions/runs/47128514336)

### ロールバック

Redmine を停止し、退避したディレクトリを元の場所に戻します。Git で更新した場合は、作業ツリーを確認して控えておいたコミット SHA に切り替えます。ベースラインを保持するためにプラグイン設定を残し、Redmine を再起動します。

### アンインストール

プラグインが存在する間に Redmine アプリケーションディレクトリから `bundle exec rake redmine_canvas_gantt:uninstall RAILS_ENV=production` を実行し、その後プラグインディレクトリを削除して Redmine を再起動します。`plugin_redmine_canvas_gantt` 設定行全体が削除され、ベースラインとプラグイン既定値も消去されます。ブラウザーの `localStorage` は削除されません。Docker では Redmine サービス内でタスクを実行してください。

## 使い方

Redmine REST API とプロジェクトの **設定 → モジュール** にある **Canvas Gantt** を有効化し、`view_canvas_gantt` を付与してプロジェクトメニューからチャートを開きます。チケットの編集・作成・削除・関連付けには対象プロジェクトの Redmine 標準権限が必要です。ベースライン保存を許可するロールにだけ `manage_canvas_gantt_baseline` を付与してください。

### 作業タイマー

チケットの作業時間を計測し、Redmine 標準の作業時間入力フォームで記録できます。

### ベースライン snapshot

プロジェクトごとに 1 件の日程 snapshot を保存し、現在のチャートと比較できます。新しい snapshot を保存すると前のものが置き換わります。

### ワークロード、表示設定、出力

予定・実績のワークロードを確認し、ブラウザープロファイルに表示設定を保存して、現在のビューを出力できます。

## 共有ビュー、フィルタ、クエリパラメータ

対応する URL パラメータと Redmine 保存済みクエリで、業務上のフィルタや表示状態を共有できます。

## 設定

Canvas Gantt にプラグイン設定画面はありません。ベースラインは Redmine のプラグイン設定に、表示設定は各ブラウザープロファイルに保存されます。

### データ payload の安全上限

data endpoint は、上限を超えた完全な payload を途中で切り詰めず拒否します。管理者は組み込み上限を環境変数で引き下げられます。

### 業務カレンダー

名前付き業務カレンダーでは、週次非稼働日、祝日、会社休日、振替稼働日を設定できます。カレンダーディレクトリでは YAML 設定一式または全プロジェクト共通の単一 `holiday.csv` を使用し、CSV と YAML は同じ場所に共存できません。

#### YAMLで詳細なカレンダーを設定する

YAML では名前付きカレンダー、プロジェクト割当、継承、稼働日上書きを設定できます。

#### CSVで全プロジェクト共通の休日一覧を設定する

全プロジェクト共通の休日一覧には、カレンダーディレクトリ直下に `holiday.csv` を 1 つ配置します。同じディレクトリに YAML カレンダーファイルを置かないでください。

#### YAML形式で休日ファイルを生成する

リポジトリには国別休日カレンダーの生成ツールがあります。

#### 再読込

実行時にカレンダーファイルを確認し、不正な再読込では直前の正常な snapshot を維持します。

### 互換性メモ

Redmica UI Extension の Select2 の挙動がチャート操作に干渉する場合は、同拡張の設定で検索可能なセレクトボックスを無効にしてください。

## Docker クイックスタート

このリポジトリには、ローカルでの評価用に使い捨ての Docker Compose 環境があります。サンプル資格情報を使用するため、ネットワークへ公開したり、本番データに使ったりしないでください。

### スタックを起動

リポジトリのルートで `docker compose up -d --wait` を実行します。

### 初期データを投入

初期データの投入方法は上記マニュアルのナビゲーションから確認してください。テスト fixture は新規の使い捨て DB だけで読み込んでください。既存レコードを上書きする場合があります。

### プロジェクトで Canvas Gantt を有効化

プロジェクトのモジュールを有効にし、`view_canvas_gantt` と、必要なチケット操作に応じた Redmine 標準権限を付与します。

### スタックを停止

リポジトリのルートで `docker compose down` を実行します。

## 開発

SPA は `spa/` にあります。フロントエンドの準備と開発コマンドは[spa/README_ja.md](spa/README_ja.md)を参照してください。
