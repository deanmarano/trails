import { ApplicationController } from "./application-controller.ts";
import { Post } from "../models/post.ts";

export class PostsController extends ApplicationController {
  declare posts: Post[];
  async index(): Promise<void> {
    this.posts = await Post.order({ id: "desc" }).limit(5).toArray();
  }
  async create(): Promise<void> {
    const attributes = this.params.expect({ post: ["title"] });
    await Post.transaction(() => Post.create(attributes));
    await this.redirectTo("/posts", { status: 303 });
  }
  async update(): Promise<void> {
    const post = await Post.find(this.params.expect("id"));
    await post.updateBang(this.params.expect({ post: ["title"] }));
    await this.redirectTo("/posts", { status: 303 });
  }
  async destroy(): Promise<void> {
    const post = await Post.find(this.params.expect("id"));
    await post.destroyBang();
    await this.redirectTo("/posts", { status: 303 });
  }
}
