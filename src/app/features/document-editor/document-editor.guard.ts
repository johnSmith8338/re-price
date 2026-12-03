import { CanDeactivateFn } from "@angular/router";
import { DocumentEditor } from "./document-editor";

export const documentEditorCanDeactivate: CanDeactivateFn<DocumentEditor> = (
    component
) => component.canDeactivate();