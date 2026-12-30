import { Migration } from "@blazetrails/activerecord";

export class AddBodyToPosts extends Migration.get("8.0") {
  async change(): Promise<void> {
    await this.addColumn("posts", "body", "text", { default: "migrated" });
  }
}
