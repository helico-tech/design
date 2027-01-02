'use client';

import type * as React from 'react';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import type { fileIconSpec } from './file-icon.spec';

export type FileKind = (typeof fileIconSpec.attributes.kind)[number];

export interface FileIconProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  name?: string;
  /** MIME type, when known. A generic type falls back to the file name. */
  type?: string;
  kind?: FileKind;
  size?: (typeof fileIconSpec.axes.size)[number];
  /** Set when the kind is already given in words beside the icon. */
  decorative?: boolean;
}

const suffixes = new Map<string, FileKind>(
  (
    [
      ['picture', 'png jpg jpeg webp gif svg avif bmp ico tiff heic'],
      ['sound', 'mp3 wav ogg flac aac m4a opus'],
      ['video', 'mp4 mov mkv webm avi m4v'],
      ['text', 'txt pdf md doc docx odt rtf'],
      ['table', 'csv tsv xls xlsx ods parquet'],
      ['slides', 'ppt pptx odp'],
      ['code', 'html css js jsx ts tsx json xml yaml yml sh py rb rs go java c cpp sql'],
      ['archive', 'zip gz tar rar 7z bz2 xz'],
      ['font', 'ttf otf woff woff2'],
    ] as const
  ).flatMap(([kind, list]) => list.split(' ').map((ext) => [ext, kind] as const)),
);

export function kindFromExtension(name: string): FileKind | undefined {
  return name.includes('.') ? suffixes.get(name.split('.').at(-1)!.toLowerCase()) : undefined;
}

function kindOf(name = '', type = ''): FileKind {
  const ext = kindFromExtension(name);
  if (ext) return ext;
  const mime = type.toLowerCase().split(';')[0]!.trim();
  if (mime.startsWith('image/')) return 'picture';
  if (mime.startsWith('audio/')) return 'sound';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('font/')) return 'font';
  if (/spreadsheet|excel|\/csv$|tab-separated/.test(mime)) return 'table';
  if (/presentation|powerpoint/.test(mime)) return 'slides';
  if (/zip|\/x-tar|\/x-rar/.test(mime)) return 'archive';
  if (/pdf|word/.test(mime)) return 'text';
  if (/json|javascript|xml|\/html$|\/css$/.test(mime)) return 'code';
  return mime.startsWith('text/') ? 'text' : 'unknown';
}

const marks: Record<FileKind, string> = {
  folder: 'M2 7V5h7l3 3h10v11H2z',
  picture: 'm7 16 3-4 3 3 2-2 2 3',
  sound: 'M11 16v-6l6-1v6m-6 1h-2m8-1h-2',
  video: 'm10 10 5 3-5 3z',
  text: 'M8 11h8m-8 3h8m-8 3h5',
  table: 'M8 10h8v8H8zM8 14h8m-4-4v8',
  slides: 'M8 10h8v6H8zM12 16v3',
  code: 'm10 11-2 2 2 2m4-4 2 2-2 2',
  archive: 'M11 9h2m-2 3h2m-2 3h2m-2 3h2',
  font: 'm8 17 4-8 4 8m-6-3h4',
  unknown: 'M10 11a2 2 0 1 1 3 2l-1 1m0 3h.01',
};

const kindLabels = {
  unknown: 'fileKindUnknown',
  folder: 'fileKindFolder',
  picture: 'fileKindPicture',
  sound: 'fileKindSound',
  video: 'fileKindVideo',
  text: 'fileKindText',
  table: 'fileKindTable',
  slides: 'fileKindSlides',
  code: 'fileKindCode',
  archive: 'fileKindArchive',
  font: 'fileKindFont',
} as const;

/** A generic kind, not the logo of an application. */
export function FileIcon({
  name,
  type,
  kind = kindOf(name, type),
  size = 'md',
  decorative,
  ...props
}: FileIconProps): React.ReactElement {
  const { strings } = useDesign();
  const field = useFieldControl('group', undefined, false);
  return (
    <span
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': strings[kindLabels[kind]] })}
      {...props}
      aria-describedby={props['aria-describedby'] ?? (decorative ? undefined : field?.describedBy)}
      data-slot="file-icon"
      data-kind={kind}
      data-size={size}
    >
      <svg
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {kind !== 'folder' && <path d="M5 2h9l5 5v15H5zM14 2v5h5" vectorEffect="non-scaling-stroke" />}
        <path d={marks[kind]} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
