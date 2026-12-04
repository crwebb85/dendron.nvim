import type { NoteProps } from "@dendronhq/common-all";
import { execa } from "execa";
import axios from "axios";
import _ from "lodash";

export type { CommentObject, CommentJSONValue } from "comment-json";

export type DHookFunction = (opts: {
  note: NoteProps;
  execa: typeof execa;
  axios: typeof axios;
  _: typeof _;
}) => Promise<NoteProps>;
