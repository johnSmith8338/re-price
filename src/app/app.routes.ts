import { Routes } from '@angular/router';
import { documentEditorCanDeactivate } from './features/document-editor/document-editor.guard';

export const routes: Routes = [
    {
        path: '',
        title: 'RePrice',
        loadComponent: () => import('./features/home/home')
            .then(m => m.Home)
    },
    {
        path: 'documents/new',
        title: 'Новая переоценка',
        loadComponent: () => import('./features/document-editor/document-editor')
            .then(m => m.DocumentEditor),
        canDeactivate: [documentEditorCanDeactivate]
    },
    {
        path: 'documents/:id',
        title: 'Переоценка',
        loadComponent: () => import('./features/document-editor/document-editor')
            .then(m => m.DocumentEditor),
        canDeactivate: [documentEditorCanDeactivate]
    },
    {
        path: 'settings',
        title: 'Настройки',
        loadComponent: () => import('./features/settings/settings')
            .then(m => m.Settings)
    },
    {
        path: '**',
        redirectTo: ''
    }
];
