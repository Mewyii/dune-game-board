import { ComponentType } from '@angular/cdk/portal';
import { Injectable, inject } from '@angular/core';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { BehaviorSubject } from 'rxjs';
import { DialogMinimizedResult, dialogMinimizedResult } from '../../types/common/minimizable-dialog';

export interface MinimizedDialog {
  id: string;
  title: string;
}

export interface MinimizableDialogOptions<TComponent, TResult> {
  /** Only one dialog per id can be open or minimized at the same time. */
  id: string;
  title: string;
  component: ComponentType<TComponent>;
  config: MatDialogConfig;
  onClosed: (result: TResult | undefined) => void;
}

export interface MinimizedPreviewOptions {
  /** Only one dialog per id can be open or minimized at the same time. */
  id: string;
  title: string;
  /** Returns undefined if there is nothing to preview right now. */
  openPreview: () => MatDialogRef<unknown, unknown> | undefined;
}

/**
 * Opens dialogs that can be minimized to look at the game board and opened again later.
 * The dialog components must keep their state in services, since they are recreated when opened again.
 */
@Injectable({
  providedIn: 'root',
})
export class MinimizableDialogsService {
  private dialog = inject(MatDialog);

  private minimizedDialogsSubject = new BehaviorSubject<MinimizedDialog[]>([]);
  minimizedDialogs$ = this.minimizedDialogsSubject.asObservable();

  private openDialogRefs = new Map<string, MatDialogRef<unknown, unknown>>();
  private dialogOptionsById = new Map<string, MinimizableDialogOptions<unknown, unknown>>();
  private previewOptionsById = new Map<string, MinimizedPreviewOptions>();

  open<TComponent, TResult>(options: MinimizableDialogOptions<TComponent, TResult>) {
    this.close(options.id);
    this.dialogOptionsById.set(options.id, options as MinimizableDialogOptions<unknown, unknown>);
    this.openDialog(options);
  }

  /**
   * Adds a minimized entry that opens a read-only preview when restored.
   * Closing the preview minimizes it again, until the entry is closed via its id.
   */
  addMinimizedPreview(options: MinimizedPreviewOptions) {
    this.close(options.id);
    this.previewOptionsById.set(options.id, options);
    this.addMinimizedDialog({ id: options.id, title: options.title });
  }

  hasDialog(dialogId: string) {
    return this.dialogOptionsById.has(dialogId) || this.previewOptionsById.has(dialogId);
  }

  restore(dialogId: string) {
    const previewOptions = this.previewOptionsById.get(dialogId);
    if (previewOptions) {
      this.openPreview(previewOptions);
      return;
    }

    const options = this.dialogOptionsById.get(dialogId);
    this.removeMinimizedDialog(dialogId);
    if (options) {
      this.openDialog(options);
    }
  }

  /** Closes the dialog without a result, no matter if it is open or minimized. */
  close(dialogId: string) {
    this.dialogOptionsById.delete(dialogId);
    this.previewOptionsById.delete(dialogId);
    this.removeMinimizedDialog(dialogId);

    const dialogRef = this.openDialogRefs.get(dialogId);
    this.openDialogRefs.delete(dialogId);
    dialogRef?.close();
  }

  private openDialog<TComponent, TResult>(options: MinimizableDialogOptions<TComponent, TResult>) {
    const dialogRef = this.dialog.open<TComponent, unknown, TResult | DialogMinimizedResult>(options.component, {
      ...options.config,
      disableClose: true,
    });
    this.openDialogRefs.set(options.id, dialogRef);

    dialogRef.afterClosed().subscribe((result) => {
      const wasClosedFromOutside = this.openDialogRefs.get(options.id) !== dialogRef;
      if (wasClosedFromOutside) {
        return;
      }
      this.openDialogRefs.delete(options.id);

      if (result === dialogMinimizedResult) {
        this.addMinimizedDialog({ id: options.id, title: options.title });
        return;
      }

      this.dialogOptionsById.delete(options.id);
      options.onClosed(result);
    });
  }

  private openPreview(options: MinimizedPreviewOptions) {
    const dialogRef = options.openPreview();
    if (!dialogRef) {
      return;
    }

    this.removeMinimizedDialog(options.id);
    this.openDialogRefs.set(options.id, dialogRef);

    dialogRef.afterClosed().subscribe(() => {
      const wasClosedFromOutside = this.openDialogRefs.get(options.id) !== dialogRef;
      if (wasClosedFromOutside) {
        return;
      }
      this.openDialogRefs.delete(options.id);
      this.addMinimizedDialog({ id: options.id, title: options.title });
    });
  }

  private addMinimizedDialog(minimizedDialog: MinimizedDialog) {
    this.minimizedDialogsSubject.next([...this.minimizedDialogsSubject.value, minimizedDialog]);
  }

  private removeMinimizedDialog(dialogId: string) {
    const remainingDialogs = this.minimizedDialogsSubject.value.filter((dialog) => dialog.id !== dialogId);
    this.minimizedDialogsSubject.next(remainingDialogs);
  }
}
