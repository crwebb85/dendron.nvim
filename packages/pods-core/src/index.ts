import {
  GitPunchCardExportPod,
  JSONExportPod,
  JSONImportPod,
  JSONPublishPod,
} from "./builtin/index.js";
import { AirtableExportPod, AirtablePublishPod } from "./builtin/AirtablePod.js";
import { GDocImportPod } from "./builtin/GDocPod.js";
import {
  GithubIssueImportPod,
  GithubIssuePublishPod,
} from "./builtin/GithubIssuePod.js";
import { GraphvizExportPod } from "./builtin/GraphvizPod.js";
import { HTMLPublishPod } from "./builtin/HTMLPod.js";
import {
  MarkdownExportPod,
  MarkdownImportPod,
  MarkdownPublishPod,
} from "./builtin/MarkdownPod.js";
import { NextjsExportPod } from "./builtin/NextjsExportPod.js";
import type { PodClassEntryV4 } from "./types.js";
import { NotionExportPod } from "./builtin/NotionPod.js";
import type { JSONSchemaType } from "ajv";
import { OrbitImportPod } from "./builtin/OrbitPod.js";
import type {
  Page,
  TitlePropertyValue,
} from "@notionhq/client/build/src/api-types";
import { Client } from "@notionhq/client";

export * from "./basev3.js";
export * from "./builtin/index.js";
export * from "./types.js";
export * from "./utils.js";

// TODO: export via own module
export * from "./v2/external-services/ExternalConnectionManager.js";
export * from "./v2/external-services/AirtableConnection.js";
export * from "./v2/external-services/GoogleDocsConnection.js";
export * from "./v2/external-services/NotionConnection.js";
export * from "./v2/PodConfigManager.js";
export * from "./v2/ExportPodBase.js";
export * from "./v2/ConfigFileUtils.js";
export * from "./v2/index.js";

export function getAllExportPods(): PodClassEntryV4[] {
  return [
    JSONExportPod,
    GitPunchCardExportPod,
    MarkdownExportPod,
    GraphvizExportPod,
    AirtableExportPod,
    NextjsExportPod,
    NotionExportPod,
  ];
}
export function getAllPublishPods(): PodClassEntryV4[] {
  return [
    JSONPublishPod,
    MarkdownPublishPod,
    HTMLPublishPod,
    GithubIssuePublishPod,
    AirtablePublishPod,
  ];
}
export function getAllImportPods(): PodClassEntryV4[] {
  return [
    JSONImportPod,
    MarkdownImportPod,
    GithubIssueImportPod,
    GDocImportPod,
    OrbitImportPod,
  ];
}

export enum CopyAsFormat {
  JSON = "JSON",
  MARKDOWN = "Markdown",
}

export function getAllCopyAsFormat(): CopyAsFormat[] {
  return Object.values(CopyAsFormat);
}

export { Client };
export type { JSONSchemaType, Page, TitlePropertyValue };
