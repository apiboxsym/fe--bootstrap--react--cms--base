import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

type RichTextEditorProps = {
  label: string
  value: string
  placeholder?: string
  minHeight?: string
  onChange: (value: string) => void
}

export function RichTextEditor({
  label,
  value,
  placeholder,
  minHeight = '12rem',
  onChange,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'admin-richtext__content',
        style: `min-height:${minHeight}`,
        'data-placeholder': placeholder ?? '',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML())
    },
  })

  if (editor && editor.getHTML() !== value) {
    editor.commands.setContent(value || '', { emitUpdate: false })
  }

  const toolbarGroups = [
    [
      {
        label: 'Undo',
        title: 'Undo',
        active: false,
        disabled: !editor?.can().chain().focus().undo().run(),
        onClick: () => editor?.chain().focus().undo().run(),
      },
      {
        label: 'Redo',
        title: 'Redo',
        active: false,
        disabled: !editor?.can().chain().focus().redo().run(),
        onClick: () => editor?.chain().focus().redo().run(),
      },
    ],
    [
      {
        label: 'P',
        title: 'Paragraph',
        active: editor?.isActive('paragraph') ?? false,
        disabled: false,
        onClick: () => editor?.chain().focus().setParagraph().run(),
      },
      {
        label: 'H2',
        title: 'Heading 2',
        active: editor?.isActive('heading', { level: 2 }) ?? false,
        disabled: false,
        onClick: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        label: 'H3',
        title: 'Heading 3',
        active: editor?.isActive('heading', { level: 3 }) ?? false,
        disabled: false,
        onClick: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(),
      },
    ],
    [
      {
        label: 'B',
        title: 'Bold',
        active: editor?.isActive('bold') ?? false,
        disabled: !editor?.can().chain().focus().toggleBold().run(),
        onClick: () => editor?.chain().focus().toggleBold().run(),
      },
      {
        label: 'I',
        title: 'Italic',
        active: editor?.isActive('italic') ?? false,
        disabled: !editor?.can().chain().focus().toggleItalic().run(),
        onClick: () => editor?.chain().focus().toggleItalic().run(),
      },
      {
        label: 'S',
        title: 'Strike',
        active: editor?.isActive('strike') ?? false,
        disabled: !editor?.can().chain().focus().toggleStrike().run(),
        onClick: () => editor?.chain().focus().toggleStrike().run(),
      },
    ],
    [
      {
        label: 'UL',
        title: 'Bullet list',
        active: editor?.isActive('bulletList') ?? false,
        disabled: !editor?.can().chain().focus().toggleBulletList().run(),
        onClick: () => editor?.chain().focus().toggleBulletList().run(),
      },
      {
        label: 'OL',
        title: 'Ordered list',
        active: editor?.isActive('orderedList') ?? false,
        disabled: !editor?.can().chain().focus().toggleOrderedList().run(),
        onClick: () => editor?.chain().focus().toggleOrderedList().run(),
      },
      {
        label: 'Q',
        title: 'Blockquote',
        active: editor?.isActive('blockquote') ?? false,
        disabled: !editor?.can().chain().focus().toggleBlockquote().run(),
        onClick: () => editor?.chain().focus().toggleBlockquote().run(),
      },
      {
        label: 'HR',
        title: 'Horizontal rule',
        active: false,
        disabled: !editor?.can().chain().focus().setHorizontalRule().run(),
        onClick: () => editor?.chain().focus().setHorizontalRule().run(),
      },
    ],
    [
      {
        label: 'Clear',
        title: 'Clear formatting',
        active: false,
        disabled: false,
        onClick: () => editor?.chain().focus().unsetAllMarks().clearNodes().run(),
      },
    ],
  ] as const

  return (
    <div className="admin-richtext">
      <div className="form-label mb-2">{label}</div>

      <div className="admin-richtext__toolbar">
        {toolbarGroups.map((group, groupIndex) => (
          <div className="admin-richtext__toolbar-group" key={groupIndex}>
            {group.map((item) => (
              <button
                key={item.title}
                className={`admin-richtext__tool ${item.active ? 'is-active' : ''}`}
                type="button"
                title={item.title}
                aria-label={item.title}
                disabled={item.disabled}
                onClick={item.onClick}
              >
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="admin-richtext__surface">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
