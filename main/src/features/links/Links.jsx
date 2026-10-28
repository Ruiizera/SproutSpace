import { useEffect, useState } from 'react'

const emptyLink = { title: '', url: '', categoryId: '' }

const normalizeUrl = (value) => {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withProtocol)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    return url.href
  } catch {
    return ''
  }
}

export default function Links({
  links,
  categories,
  onAddLink,
  onUpdateLink,
  onDeleteLink,
  onAddCategory,
  onDeleteCategory
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyLink)
  const [formError, setFormError] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [categoryError, setCategoryError] = useState('')

  useEffect(() => {
    if (filter !== 'all' && filter !== 'none' && !categories.some(category => category.id === filter)) {
      setFilter('all')
    }
    if (form.categoryId && !categories.some(category => category.id === form.categoryId)) {
      setForm(current => ({ ...current, categoryId: '' }))
    }
  }, [categories, filter, form.categoryId])

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setForm(emptyLink)
    setFormError('')
  }

  const openAdd = () => {
    setEditingId(null)
    setForm(emptyLink)
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (link) => {
    setEditingId(link.id)
    setForm({
      title: link.title,
      url: link.url,
      categoryId: link.category_id || ''
    })
    setFormError('')
    setFormOpen(true)
  }

  const handleAddCategory = async (event) => {
    event.preventDefault()
    const name = categoryName.trim()
    if (!name) {
      setCategoryError('Enter a category name.')
      return
    }
    const exists = categories.some(category => category.name.toLowerCase() === name.toLowerCase())
    if (exists) {
      setCategoryError('That category already exists.')
      return
    }
    const saved = await onAddCategory(name)
    if (!saved) return
    setCategoryName('')
    setCategoryError('')
  }

  const handleSaveLink = async (event) => {
    event.preventDefault()
    const title = form.title.trim()
    const url = normalizeUrl(form.url)
    if (!title) {
      setFormError('Add a title.')
      return
    }
    if (!url) {
      setFormError('Enter a valid link, like https://example.com.')
      return
    }

    const payload = {
      title,
      url,
      category_id: form.categoryId || null
    }
    const saved = editingId
      ? await onUpdateLink(editingId, payload)
      : await onAddLink(payload)
    if (saved) closeForm()
  }

  const query = search.trim().toLowerCase()
  const visibleLinks = links.filter(link => {
    const matchesCategory =
      filter === 'all' ||
      (filter === 'none' && !link.category_id) ||
      link.category_id === filter
    if (!matchesCategory) return false
    if (!query) return true
    return link.title.toLowerCase().includes(query) || link.url.toLowerCase().includes(query)
  })

  const categoryNameFor = (id) => categories.find(category => category.id === id)?.name

  return (
    <div className="links-view">
      <div className="links-header">
        <div>
          <h2>Link Garden 🔗</h2>
          <p className="subtitle">Save pages and group them by category.</p>
        </div>
        <button type="button" onClick={formOpen && !editingId ? closeForm : openAdd}>
          {formOpen && !editingId ? 'Close' : 'Add link'}
        </button>
      </div>

      <div className="links-search">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search links..."
          aria-label="Search links"
        />
      </div>

      <section className="links-categories">
        <p className="links-section-label">Categories</p>
        <form className="links-category-form" onSubmit={handleAddCategory}>
          <input
            type="text"
            value={categoryName}
            onChange={(event) => {
              setCategoryName(event.target.value)
              setCategoryError('')
            }}
            placeholder="Add a category..."
            aria-label="Category name"
          />
          <button type="submit">Add category</button>
        </form>
        {categoryError && <p className="links-form-error">{categoryError}</p>}
        {categories.length === 0 ? (
          <p className="budget-empty">No categories yet. Add one, then assign it when you save a link.</p>
        ) : (
          <div className="links-category-list">
            {categories.map(category => (
              <span key={category.id} className="links-category-chip">
                {category.name}
                <button
                  type="button"
                  onClick={() => onDeleteCategory(category.id)}
                  aria-label={`Delete ${category.name}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <div className="filter-tabs links-filters" role="group" aria-label="Filter by category">
        <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          All
        </button>
        <button type="button" className={filter === 'none' ? 'active' : ''} onClick={() => setFilter('none')}>
          Uncategorized
        </button>
        {categories.map(category => (
          <button
            key={category.id}
            type="button"
            className={filter === category.id ? 'active' : ''}
            onClick={() => setFilter(category.id)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {formOpen && (
        <form className="links-form" onSubmit={handleSaveLink} onKeyDown={(event) => event.key === 'Escape' && closeForm()}>
          <p className="links-section-label">{editingId ? 'Edit link' : 'New link'}</p>
          <input
            type="text"
            value={form.title}
            onChange={(event) => setForm(current => ({ ...current, title: event.target.value }))}
            placeholder="Title"
            aria-label="Link title"
            autoFocus
          />
          <input
            type="text"
            value={form.url}
            onChange={(event) => setForm(current => ({ ...current, url: event.target.value }))}
            placeholder="https://example.com"
            aria-label="Link URL"
          />
          <select
            value={form.categoryId}
            onChange={(event) => setForm(current => ({ ...current, categoryId: event.target.value }))}
            aria-label="Category"
          >
            <option value="">No category</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {formError && <p className="links-form-error">{formError}</p>}
          <div className="account-form-actions">
            <button type="submit">{editingId ? 'Save link' : 'Add link'}</button>
            <button type="button" className="account-cancel-btn" onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {links.length === 0 && <p className="budget-empty">No links yet. Add one to start your list.</p>}
      {links.length > 0 && visibleLinks.length === 0 && (
        <p className="budget-empty">No links match this search or category.</p>
      )}

      <div className="links-grid">
        {visibleLinks.map(link => {
          const category = categoryNameFor(link.category_id)
          return (
            <article key={link.id} className="links-card">
              <a
                className="links-card-open"
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="links-card-title">{link.title}</span>
                <span className="links-card-url">{link.url}</span>
                {category && <span className="links-card-category">{category}</span>}
              </a>
              <div className="links-card-actions">
                <button type="button" onClick={() => openEdit(link)} aria-label={`Edit ${link.title}`}>
                  Edit
                </button>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => onDeleteLink(link.id)}
                  aria-label={`Delete ${link.title}`}
                >
                  Delete
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
