import {
  MetadataService,
  WorkspaceActivationContext,
} from "@dendronhq/engine-server";
import { BlankInitializer } from "./blankInitializer.js";
import { SeedBrowserInitializer } from "./seedBrowserInitializer.js";
import { TutorialInitializer } from "./tutorialInitializer.js";
import type { WorkspaceInitializer } from "./workspaceInitializer.js";

/**
 * Factory class for creating WorkspaceInitializer types
 */
export class WorkspaceInitFactory {
  static create(): WorkspaceInitializer | undefined {
    switch (MetadataService.instance().getActivationContext()) {
      case WorkspaceActivationContext.tutorial:
        return new TutorialInitializer();

      case WorkspaceActivationContext.seedBrowser:
        return new SeedBrowserInitializer();

      default:
        return new BlankInitializer();
    }
  }
}
