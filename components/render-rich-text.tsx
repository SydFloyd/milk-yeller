import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { RichText } from "@payloadcms/richtext-lexical/react";
import type {
  Article as PayloadArticle,
  PhotoCollection as PayloadPhotoCollection,
} from "@/payload-types";

type RichTextData =
  PayloadArticle["body"] | NonNullable<PayloadPhotoCollection["introduction"]>;

export function RenderRichText({ data }: { data: RichTextData }) {
  return <RichText data={data as SerializedEditorState} />;
}
