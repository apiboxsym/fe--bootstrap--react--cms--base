import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  ArrowClockwise,
  ArrowCounterclockwise,
  DashLg,
  Eraser,
  ListOl,
  ListUl,
  Paragraph,
  Quote,
  TypeBold,
  TypeH2,
  TypeH3,
  TypeItalic,
  TypeStrikethrough,
} from 'react-bootstrap-icons'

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
        icon: ArrowCounterclockwise,
        title: 'Undo',
        active: false,
        disabled: !editor?.can().chain().focus().undo().run(),
        onClick: () => editor?.chain().focus().undo().run(),
      },
      {
        icon: ArrowClockwise,
        title: 'Redo',
        active: false,
        disabled: !editor?.can().chain().focus().redo().run(),
        onClick: () => editor?.chain().focus().redo().run(),
      },
    ],
    [
      {
        icon: Paragraph,
        title: 'Paragraph',
        active: editor?.isActive('paragraph') ?? false,
        disabled: false,
        onClick: () => editor?.chain().focus().setParagraph().run(),
      },
      {
        icon: TypeH2,
        title: 'Heading 2',
        active: editor?.isActive('heading', { level: 2 }) ?? false,
        disabled: false,
        onClick: () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        icon: TypeH3,
        title: 'Heading 3',
        active: editor?.isActive('heading', { level: 3 }) ?? false,
        disabled: false,
        onClick: () => editor?.chain().focus().toggleHeading({ level: 3 }).run(),
      },
    ],
    [
      {
        icon: TypeBold,
        title: 'Bold',
        active: editor?.isActive('bold') ?? false,
        disabled: !editor?.can().chain().focus().toggleBold().run(),
        onClick: () => editor?.chain().focus().toggleBold().run(),
      },
      {
        icon: TypeItalic,
        title: 'Italic',
        active: editor?.isActive('italic') ?? false,
        disabled: !editor?.can().chain().focus().toggleItalic().run(),
        onClick: () => editor?.chain().focus().toggleItalic().run(),
      },
      {
        icon: TypeStrikethrough,
        title: 'Strike',
        active: editor?.isActive('strike') ?? false,
        disabled: !editor?.can().chain().focus().toggleStrike().run(),
        onClick: () => editor?.chain().focus().toggleStrike().run(),
      },
    ],
    [
      {
        icon: ListUl,
        title: 'Bullet list',
        active: editor?.isActive('bulletList') ?? false,
        disabled: !editor?.can().chain().focus().toggleBulletList().run(),
        onClick: () => editor?.chain().focus().toggleBulletList().run(),
      },
      {
        icon: ListOl,
        title: 'Ordered list',
        active: editor?.isActive('orderedList') ?? false,
        disabled: !editor?.can().chain().focus().toggleOrderedList().run(),
        onClick: () => editor?.chain().focus().toggleOrderedList().run(),
      },
      {
        icon: Quote,
        title: 'Blockquote',
        active: editor?.isActive('blockquote') ?? false,
        disabled: !editor?.can().chain().focus().toggleBlockquote().run(),
        onClick: () => editor?.chain().focus().toggleBlockquote().run(),
      },
      {
        icon: DashLg,
        title: 'Horizontal rule',
        active: false,
        disabled: !editor?.can().chain().focus().setHorizontalRule().run(),
        onClick: () => editor?.chain().focus().setHorizontalRule().run(),
      },
    ],
    [
      {
        icon: Eraser,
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
                <item.icon aria-hidden="true" />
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
