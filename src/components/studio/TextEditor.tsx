import { useRef, useCallback, ChangeEvent } from 'react';
import {
  DocumentArrowUpIcon,
  TrashIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { useStudioStore } from '../../store/studioStore';
import { countWords, countCharacters, estimateDuration, parseSRT, srtToSegments } from '../../utils/audioUtils';
import { formatDuration } from '../../utils/formatTime';
import toast from 'react-hot-toast';

export function TextEditor() {
  const { text, setText, clearText, importText, speed, segmentMode, splitIntoSegments } = useStudioStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const srtInputRef = useRef<HTMLInputElement>(null);

  const wordCount = countWords(text);
  const charCount = countCharacters(text);
  const estimatedDuration = estimateDuration(text, speed);

  const handleTextChange = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
  }, [setText]);

  const handleImportTxt = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      importText(content);
      toast.success(`Imported "${file.name}"`);
    } catch (error) {
      toast.error('Failed to import file');
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [importText]);

  const handleImportSrt = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const entries = parseSRT(content);
      const segments = srtToSegments(entries);
      
      if (segments.length === 0) {
        toast.error('No valid subtitles found in file');
        return;
      }

      importText(segments.join('\n\n'));
      toast.success(`Imported ${segments.length} subtitles`);
    } catch (error) {
      toast.error('Failed to parse SRT file');
    }

    // Reset input
    if (srtInputRef.current) {
      srtInputRef.current.value = '';
    }
  }, [importText]);

  const handleClear = useCallback(() => {
    if (text && window.confirm('Are you sure you want to clear all text?')) {
      clearText();
      toast.success('Text cleared');
    }
  }, [text, clearText]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <h3 className="text-white font-semibold">Script Input</h3>
        <div className="flex items-center gap-2">
          {/* Import TXT */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt"
            onChange={handleImportTxt}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
          >
            <DocumentArrowUpIcon className="w-4 h-4" />
            Import .txt
          </button>

          {/* Import SRT */}
          <input
            ref={srtInputRef}
            type="file"
            accept=".srt"
            onChange={handleImportSrt}
            className="hidden"
          />
          <button
            onClick={() => srtInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-zinc-400 hover:text-white hover:bg-[#2a2a2a] rounded-lg transition-colors"
          >
            <DocumentTextIcon className="w-4 h-4" />
            Import .srt
          </button>

          {/* Clear */}
          <button
            onClick={handleClear}
            disabled={!text}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            <TrashIcon className="w-4 h-4" />
            Clear
          </button>
        </div>
      </div>

      {/* Text area */}
      <div className="relative">
        <textarea
          value={text}
          onChange={handleTextChange}
          placeholder="Enter or paste your script here...

You can type directly, import a .txt file, or import subtitles from a .srt file.

Tip: For longer scripts, enable Segment Mode to split your text into manageable parts."
          className="w-full h-80 bg-[#111] border border-[#2a2a2a] rounded-xl p-4 text-white placeholder-zinc-600 resize-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
        />

        {/* Character limit warning */}
        {charCount > 5000 && (
          <div className="absolute bottom-4 right-4 px-2 py-1 bg-yellow-500/20 text-yellow-500 text-xs rounded-lg">
            Long text may take longer to generate
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <span className="text-zinc-500">
            <span className="text-white font-medium">{wordCount}</span> words
          </span>
          <span className="text-zinc-500">
            <span className="text-white font-medium">{charCount}</span> characters
          </span>
          <span className="text-zinc-500">
            Est. duration: <span className="text-white font-medium">{formatDuration(estimatedDuration)}</span>
          </span>
        </div>

        {/* Segment mode toggle */}
        {segmentMode && text && (
          <button
            onClick={splitIntoSegments}
            className="text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Split into segments
          </button>
        )}
      </div>
    </div>
  );
}
