import { useEffect, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useDebouncedValue } from '../../shared/lib/useDebouncedValue'
import { queryKeys } from '../../shared/api/queryKeys'
import { normalizeError } from '../../shared/api/errors'
import { Button } from '../../shared/components/Button'
import { Modal } from '../../shared/components/Modal'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { useCreateSkill, useDeleteSkill, useSkillUsage, useSkills, useUpdateSkill } from '../../entities/skill/queries'
import { getSkillUsage } from '../../entities/skill/api'
import { notify } from '../../shared/components/Feedback'
import type { SkillResponse } from '../../shared/api/types'
import type { CreateSkillRequest, UpdateSkillRequest } from '../../entities/skill/api'

const PAGE_SIZE = 20

function SkillForm({ skill, onClose }: { skill?: SkillResponse; onClose: () => void }) {
  const [name, setName] = useState(skill?.name ?? '')
  const [description, setDescription] = useState(skill?.description ?? '')
  const [formError, setFormError] = useState('')
  const queryClient = useQueryClient()
  const create = useCreateSkill()
  const update = useUpdateSkill()
  const mutation = skill ? update : create
  const error = mutation.error ? normalizeError(mutation.error) : null
  const nameError = error?.fieldErrors.find((field) => field.field === 'name')?.message
  const descriptionError = error?.fieldErrors.find((field) => field.field === 'description')?.message
  const duplicateName = error?.type === 'duplicate' && error.payload?.field === 'name'

  useEffect(() => {
    if (mutation.isSuccess) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.skills.lists() })
      notify(skill ? 'Изменения навыка сохранены.' : 'Навык создан.')
      onClose()
    }
  }, [mutation.isSuccess, onClose, queryClient])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    const normalizedName = name.trim()
    if (!normalizedName) {
      setFormError('Укажите название навыка.')
      return
    }
    if (normalizedName.length > 100) {
      setFormError('Название не должно превышать 100 символов.')
      return
    }
    if (description.length > 500) {
      setFormError('Описание не должно превышать 500 символов.')
      return
    }

    const normalizedDescription = description.trim()
    if (skill) {
      const patch: UpdateSkillRequest = {}
      if (normalizedName !== skill.name) patch.name = normalizedName
      if (normalizedDescription !== (skill.description ?? '')) patch.description = normalizedDescription
      if (Object.keys(patch).length === 0) {
        onClose()
        return
      }
      update.mutate({ id: skill.id, data: patch })
    } else {
      const request: CreateSkillRequest = { name: normalizedName, description: normalizedDescription }
      create.mutate(request)
    }
  }

  return (
    <Modal title={skill ? 'Изменить навык' : 'Новый навык'} onClose={onClose}>
      <form className="skill-form" onSubmit={submit} noValidate>
        <label className="form-field">
          <span>Название <span className="required-mark">*</span></span>
          <input autoFocus value={name} maxLength={100} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(formError || nameError || duplicateName)} aria-describedby={nameError || duplicateName || formError ? 'skill-name-error' : undefined} placeholder="Например, Java" />
          {(formError || nameError || duplicateName) && <small id="skill-name-error" className="field-error">{formError || nameError || 'Навык с таким названием уже существует.'}</small>}
          <small className="field-hint">До 100 символов. Пробелы по краям будут удалены.</small>
        </label>
        <label className="form-field">
          <span>Описание</span>
          <textarea value={description} maxLength={500} rows={4} onChange={(event) => setDescription(event.target.value)} aria-invalid={Boolean(descriptionError)} placeholder="Кратко опишите навык" />
          {descriptionError && <small className="field-error">{descriptionError}</small>}
          <small className="field-hint">{description.length} из 500 символов</small>
        </label>
        {error && !nameError && !descriptionError && !duplicateName && <p className="form-error-summary" role="alert">{error.message}</p>}
        <div className="form-actions">
          <Button variant="secondary" type="button" onClick={onClose}>Отмена</Button>
          <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Сохраняем…' : skill ? 'Сохранить изменения' : 'Создать навык'}</Button>
        </div>
      </form>
    </Modal>
  )
}

function DeleteSkillDialog({ skill, onClose }: { skill: SkillResponse; onClose: () => void }) {
  const usage = useSkillUsage(skill.id)
  const remove = useDeleteSkill()
  const error = remove.error ? normalizeError(remove.error) : null
  const [confirmed, setConfirmed] = useState(false)
  const [checkingUsage, setCheckingUsage] = useState(false)
  const queryClient = useQueryClient()

  useEffect(() => {
    if (remove.isSuccess) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.skills.lists() })
      notify('Навык удалён.')
      onClose()
    }
  }, [remove.isSuccess, onClose, queryClient])

  async function confirmDelete() {
    setConfirmed(true)
    setCheckingUsage(true)
    try {
      const currentUsage = await getSkillUsage(skill.id)
      queryClient.setQueryData(queryKeys.skills.usage(skill.id), currentUsage)
      if (currentUsage.inUse) return
      remove.mutate(skill.id)
    } catch (caughtError) {
      notify(normalizeError(caughtError).message, 'error')
      void usage.refetch()
    } finally {
      setCheckingUsage(false)
    }
  }

  return (
    <Modal title="Удалить навык?" onClose={onClose}>
      <div className="delete-dialog">
        <p>Навык <strong>{skill.name}</strong> будет удалён из справочника.</p>
        {checkingUsage && <p className="inline-status">Проверяем использование перед удалением…</p>}
        {usage.isLoading && <p className="inline-status">Загружаем сведения об использовании…</p>}
        {usage.isError && <StatePanel tone="error" title="Не удалось проверить использование" description={normalizeError(usage.error).message} action={<Button variant="secondary" onClick={() => void usage.refetch()}>Повторить проверку</Button>} />}
        {usage.data?.inUse && <div className="usage-warning" role="alert">
          <strong>Удаление недоступно</strong>
          <p>Навык используют {usage.data.developersCount} разработчиков и {usage.data.tasksCount} задач. Учитываются задачи в любом статусе, включая завершённые и отменённые.</p>
        </div>}
        {usage.data && !usage.data.inUse && <p className="usage-clear">Навык не используется и может быть удалён.</p>}
        {confirmed && remove.isError && error && <p className="form-error-summary" role="alert">{error.message}</p>}
        <div className="form-actions">
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button variant="danger" disabled={!usage.data || usage.data.inUse || usage.isError || usage.isLoading || checkingUsage || remove.isPending} onClick={() => void confirmDelete()}>
            {checkingUsage || remove.isPending ? 'Проверяем…' : 'Удалить навык'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export function SkillsPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SkillResponse | undefined>()
  const [deleting, setDeleting] = useState<SkillResponse | undefined>()
  const params = { q: debouncedSearch || undefined, page, size: PAGE_SIZE, sort: 'name,asc' }
  const skills = useSkills(params)

  function openCreate() {
    setEditing(undefined)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(undefined)
  }

  return (
    <>
      <PageHeader title="Справочник навыков" description="Навыки, которыми владеют разработчики и которые требуются задачам." actions={<Button onClick={openCreate}>Добавить навык</Button>} />
      <section className="list-toolbar" aria-label="Поиск навыков">
        <label className="search-field">
          <span className="search-field__icon" aria-hidden="true">⌕</span>
          <span className="sr-only">Поиск по навыкам</span>
          <input value={search} maxLength={100} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Найти навык…" />
          {search && <button className="clear-search" onClick={() => { setSearch(''); setPage(0) }} aria-label="Очистить поиск">×</button>}
        </label>
        <span className="toolbar-count">{skills.data ? `${skills.data.totalElements} навыков` : 'Загрузка…'}</span>
      </section>

      {skills.isLoading && <div className="table-shell" aria-label="Загрузка навыков"><div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" /></div>}
      {skills.isError && <StatePanel tone="error" title="Не удалось загрузить навыки" description={normalizeError(skills.error).message} action={<Button variant="secondary" onClick={() => void skills.refetch()}>Повторить загрузку</Button>} />}
      {skills.isSuccess && skills.data.content.length === 0 && <StatePanel title={debouncedSearch ? 'Ничего не найдено' : 'Пока нет навыков'} description={debouncedSearch ? 'Попробуйте изменить запрос или очистить поиск.' : 'Добавьте первый навык, чтобы использовать его в профилях разработчиков и задачах.'} action={debouncedSearch ? <Button variant="secondary" onClick={() => setSearch('')}>Очистить поиск</Button> : <Button onClick={openCreate}>Добавить навык</Button>} />}
      {skills.data && skills.data.content.length > 0 && <>
        <div className="table-shell">
          <table className="data-table">
            <thead><tr><th scope="col">Название</th><th scope="col">Описание</th><th scope="col" className="actions-column"><span className="sr-only">Действия</span></th></tr></thead>
            <tbody>{skills.data.content.map((skill) => <tr key={skill.id}>
              <td data-label="Название"><span className="skill-name">{skill.name}</span></td>
              <td data-label="Описание"><span className="skill-description">{skill.description || 'Описание не добавлено'}</span></td>
              <td data-label="Действия" className="row-actions">
                <button className="table-action" onClick={() => { setEditing(skill); setFormOpen(true) }}>Изменить</button>
                <button className="table-action table-action--danger" onClick={() => setDeleting(skill)}>Удалить</button>
              </td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="pagination">
          <span>{skills.data.totalElements === 0 ? 'Нет записей' : `Страница ${skills.data.page + 1} из ${Math.max(skills.data.totalPages, 1)}`}</span>
          <div className="pagination__buttons">
            <Button variant="secondary" disabled={page === 0 || skills.isFetching} onClick={() => setPage((current) => Math.max(0, current - 1))}>Назад</Button>
            <Button variant="secondary" disabled={skills.data.last || skills.isFetching} onClick={() => setPage((current) => current + 1)}>Далее</Button>
          </div>
        </div>
      </>}

      {formOpen && <SkillForm key={editing?.id ?? 'new'} skill={editing} onClose={closeForm} />}
      {deleting && <DeleteSkillDialog key={deleting.id} skill={deleting} onClose={() => setDeleting(undefined)} />}
    </>
  )
}
