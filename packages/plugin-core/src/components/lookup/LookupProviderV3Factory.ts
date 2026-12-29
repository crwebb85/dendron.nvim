import type {
  ILookupProviderOptsV3,
  ILookupProviderV3,
  INoteLookupProviderFactory,
  ISchemaLookupProviderFactory,
} from "./LookupProviderV3Interface.js";
import { SchemaLookupProvider } from "./SchemaLookupProvider.js";
import { NoteLookupProvider } from "./NoteLookupProvider.js";
import type { IDendronExtension } from "../../dendronExtensionInterface.js";

export class NoteLookupProviderFactory implements INoteLookupProviderFactory {
  private extension: IDendronExtension;

  constructor(extension: IDendronExtension) {
    this.extension = extension;
  }

  create(id: string, opts: ILookupProviderOptsV3) {
    return new NoteLookupProvider(id, opts, this.extension);
  }
}

export class SchemaLookupProviderFactory implements ISchemaLookupProviderFactory {
  private extension: IDendronExtension;

  constructor(extension: IDendronExtension) {
    this.extension = extension;
  }

  create(id: string, opts: ILookupProviderOptsV3): ILookupProviderV3 {
    return new SchemaLookupProvider(id, opts, this.extension);
  }
}
