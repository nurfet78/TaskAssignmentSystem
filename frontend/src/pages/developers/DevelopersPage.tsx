import { useEffect, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { useDebouncedValue } from '../../shared/lib/useDebouncedValue'
import { queryKeys } from '../../shared/api/queryKeys'
import { normalizeError } from '../../shared/api/errors'
import { Button } from '../../shared/components/Button'
import { Modal } from '../../shared/components/Modal'
import { PageHeader } from '../../shared/components/PageHeader'
import { StatePanel } from '../../shared/components/StatePanel'
import { notify } from '../../shared/components/Feedback'
import { useDevelopers, useChangeDeveloperEmail, useCreateDeveloper, useDeveloper, useUpdateDeveloper } from '../../entities/developer/queries'
import type { ChangeEmailRequest, CreateDeveloperRequest, UpdateDeveloperRequest } from '../../entities/developer/api'
import type { DeveloperResponse } from '../../shared/api/types'
import { useSkills } from '../../entities/skill/queries'

const PAGE_SIZE = 20
const EMAIL_PATTERN = /^(?=.{1,254}$)(?=.{1,64}@)[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

type DeveloperFormProps = { developer?: DeveloperResponse; onClose: () => void }

function DeveloperForm({ developer, onClose }: DeveloperFormProps) {
  const [skillSearch, setSkillSearch] = useState('')
  const debouncedSkillSearch = useDebouncedValue(skillSearch.trim(), 250)
  const [firstName, setFirstName] = useState(developer?.firstName ?? '')
  const [lastName, setLastName] = useState(developer?.lastName ?? '')
  const [email, setEmail] = useState(developer?.email ?? '')
  const [active, setActive] = useState(developer?.active ?? true)
  const [skillIds, setSkillIds] = useState<number[]>(developer?.skills.map((skill) => skill.id) ?? [])
  const [formError, setFormError] = useState('')
  const queryClient = useQueryClient()
  const create = useCreateDeveloper()
  const update = useUpdateDeveloper()
  const mutation = developer ? update : create
  const skills = useSkills({ q: debouncedSkillSearch || undefined, page: 0, size: 100, sort: 'name,asc' })
  const availableSkills = skills.data?.content ?? []
  const hiddenSelectedSkills = developer?.skills.filter((skill) => skillIds.includes(skill.id) && !availableSkills.some((available) => available.id === skill.id)) ?? []
  const error = mutation.error ? normalizeError(mutation.error) : null
  const fieldError = (field: string) => error?.fieldErrors.find((item) => item.field === field)?.message
  const duplicateEmail = error?.type === 'duplicate' && error.payload?.field === 'email'

  useEffect(() => {
    if (!mutation.isSuccess) return
    void queryClient.invalidateQueries({ queryKey: queryKeys.developers.lists() })
    notify(developer ? 'Данные разработчика обновлены.' : 'Разработчик добавлен.')
    onClose()
  }, [mutation.isSuccess, developer, onClose, queryClient])

  function toggleSkill(id: number) {
    setSkillIds((current) => current.includes(id) ? current.filter((skillId) => skillId !== id) : [...current, id])
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    const first = firstName.trim()
    const last = lastName.trim()
    const normalizedEmail = email.trim()
    if (!first || !last) {
      setFormError('Укажите имя и фамилию.')
      return
    }
    if (first.length > 100 || last.length > 100) {
      setFormError('Имя и фамилия не должны превышать 100 символов.')
      return
    }
    if (!developer && !normalizedEmail) {
      setFormError('Укажите email.')
      return
    }
    if (!developer && (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail))) {
      setFormError('Введите корректный email.')
      return
    }
    if (developer) {
      const data: UpdateDeveloperRequest = {
        version: developer.version,
        firstName: first,
        lastName: last,
        active,
        skillIds,
      }
      update.mutate({ id: developer.id, data })
    } else {
      const data: CreateDeveloperRequest = { firstName: first, lastName: last, email: normalizedEmail, skillIds }
      create.mutate(data)
    }
  }

  return (
    <Modal title={developer ? 'Изменить разработчика' : 'Добавить разработчика'} onClose={onClose}>
      <form className="skill-form" onSubmit={submit} noValidate>
        <div className="form-grid form-grid--two">
          <label className="form-field"><span>Имя <span className="required-mark">*</span></span><input autoFocus value={firstName} maxLength={100} onChange={(event) => setFirstName(event.target.value)} aria-invalid={Boolean(formError || fieldError('firstName'))} placeholder="Имя" />{fieldError('firstName') && <small className="field-error">{fieldError('firstName')}</small>}</label>
          <label className="form-field"><span>Фамилия <span className="required-mark">*</span></span><input value={lastName} maxLength={100} onChange={(event) => setLastName(event.target.value)} aria-invalid={Boolean(formError || fieldError('lastName'))} placeholder="Фамилия" />{fieldError('lastName') && <small className="field-error">{fieldError('lastName')}</small>}</label>
        </div>
        {!developer && <label className="form-field"><span>Email <span className="required-mark">*</span></span><input type="email" value={email} maxLength={254} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(formError || fieldError('email') || duplicateEmail)} placeholder="name@example.com" />{(fieldError('email') || duplicateEmail) && <small className="field-error">{fieldError('email') || 'Этот email уже используется.'}</small>}<small className="field-hint">Пробелы по краям будут удалены, адрес сохранится в нижнем регистре.</small></label>}
        <fieldset className="skill-picker"><legend>Навыки</legend>
        <label className="skill-picker__search search-field"><span className="search-field__icon" aria-hidden="true">⌕</span><span className="sr-only">Поиск навыка</span><input value={skillSearch} maxLength={100} onChange={(event) => setSkillSearch(event.target.value)} placeholder="Найти навык…" /></label>
        {skills.isLoading && <p className="field-hint">Загружаем справочник…</p>}
        {skills.isError && <p className="field-error">Не удалось загрузить навыки. Закройте форму и попробуйте снова.</p>}
        {skills.data?.content.map((skill) => <label key={skill.id} className="check-option"><input type="checkbox" checked={skillIds.includes(skill.id)} onChange={() => toggleSkill(skill.id)} /><span>{skill.name}</span></label>)}
        {hiddenSelectedSkills.map((skill) => <label key={skill.id} className="check-option"><input type="checkbox" checked onChange={() => toggleSkill(skill.id)} /><span>{skill.name} <small className="field-hint">(ранее выбран)</small></span></label>)}
        {skills.data?.totalElements === 0 && <p className="field-hint">Навыков по этому запросу не найдено.</p>}
        </fieldset>
        {developer && <label className="check-option check-option--active"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /><span>Разработчик активен</span></label>}
        {formError && <p className="form-error-summary" role="alert">{formError}</p>}
        {error?.type === 'optimistic_lock' && <div className="conflict-reload"><p>{error.message}</p><Button variant="secondary" onClick={async () => { await queryClient.invalidateQueries({ queryKey: queryKeys.developers.byId(developer!.id) }); onClose() }}>Загрузить актуальный профиль</Button></div>}
        {error && error.type !== 'optimistic_lock' && !formError && <p className="form-error-summary" role="alert">{error.message}</p>}
        <div className="form-actions"><Button variant="secondary" type="button" onClick={onClose}>Отмена</Button><Button type="submit" disabled={mutation.isPending || skills.isLoading || skills.isError}>{mutation.isPending ? 'Сохраняем…' : developer ? 'Сохранить изменения' : 'Добавить разработчика'}</Button></div>
      </form>
    </Modal>
  )
}

function EmailForm({ developer, onClose, onConflict }: { developer: DeveloperResponse; onClose: () => void; onConflict: () => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState('')
  const changeEmail = useChangeDeveloperEmail()
  const queryClient = useQueryClient()
  const error = changeEmail.error ? normalizeError(changeEmail.error) : null
  const duplicateEmail = error?.type === 'duplicate' && error.payload?.field === 'email'

  useEffect(() => {
    if (!changeEmail.isSuccess) return
    queryClient.setQueryData(queryKeys.developers.byId(developer.id), changeEmail.data)
    void queryClient.invalidateQueries({ queryKey: queryKeys.developers.lists() })
    notify('Email разработчика изменён.')
    onClose()
  }, [changeEmail.isSuccess, changeEmail.data, developer.id, onClose, queryClient])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = email.trim()
    if (!normalized || !EMAIL_PATTERN.test(normalized)) {
      setFormError('Введите корректный email (до 254 символов).')
      return
    }
    if (normalized.toLowerCase() === developer.email.toLowerCase()) {
      setFormError('Новый email совпадает с текущим.')
      return
    }
    setFormError('')
    const data: ChangeEmailRequest = { version: developer.version, newEmail: normalized }
    changeEmail.mutate({ id: developer.id, data })
  }

  return <Modal title="Изменить email" onClose={onClose}><form className="skill-form" onSubmit={submit} noValidate>
    <p className="current-email">Текущий адрес: <strong>{developer.email}</strong></p>
    <label className="form-field"><span>Новый email</span><input autoFocus type="email" value={email} maxLength={254} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" aria-invalid={Boolean(formError || duplicateEmail || error?.fieldErrors.some((field) => field.field === 'newEmail'))} />{(formError || duplicateEmail || error?.fieldErrors.find((field) => field.field === 'newEmail')) && <small className="field-error">{formError || error?.fieldErrors.find((field) => field.field === 'newEmail')?.message || 'Этот email уже используется.'}</small>}<small className="field-hint">Пробелы по краям удаляются. Регистр не имеет значения.</small></label>
    {error?.type === 'optimistic_lock' && <div className="conflict-reload"><p>{error.message}</p><Button variant="secondary" onClick={() => { void onConflict(); onClose() }}>Загрузить актуальные данные</Button></div>}
    <div className="form-actions"><Button variant="secondary" type="button" onClick={onClose}>Отмена</Button><Button type="submit" disabled={changeEmail.isPending}>{changeEmail.isPending ? 'Сохраняем…' : 'Сменить email'}</Button></div>
  </form></Modal>
}

function DeveloperDetails({ onClose, onEdit, onChangeEmail, onSetEmailConflictReload }: { onClose: () => void; onEdit: (developer: DeveloperResponse) => void; onChangeEmail: (developer: DeveloperResponse) => void; onSetEmailConflictReload: (reload: () => Promise<void>) => void }) {
  const { id: rawId } = useParams()
  const navigate = useNavigate()
  const id = Number(rawId)
  const developer = useDeveloper(Number.isSafeInteger(id) && id > 0 ? id : null)
  const queryClient = useQueryClient()

  async function reloadLatest() {
    if (!Number.isSafeInteger(id) || id <= 0) return
    await queryClient.invalidateQueries({ queryKey: queryKeys.developers.byId(id) })
    await developer.refetch()
  }

  if (!Number.isSafeInteger(id) || id <= 0) return <StatePanel tone="error" title="Некорректный адрес профиля" description="Идентификатор разработчика должен быть положительным числом." action={<Button variant="secondary" onClick={() => navigate('/developers')}>К списку разработчиков</Button>} />
  if (developer.isLoading) return <div className="profile-skeleton"><div /><div /><div /></div>
  if (developer.isError) {
    const error = normalizeError(developer.error)
    return <StatePanel tone="error" title={error.type === 'not_found' ? 'Разработчик не найден' : 'Не удалось загрузить профиль'} description={error.message} action={<Button variant="secondary" onClick={() => void developer.refetch()}>Повторить</Button>} />
  }
  if (!developer.data) return <StatePanel title="Профиль не найден" description="Сервер не вернул данные разработчика." />
  const person = developer.data
  return <>
    <PageHeader title={person.fullName} description="Профиль разработчика и его текущая нагрузка." actions={<><Button variant="secondary" onClick={() => { onSetEmailConflictReload(reloadLatest); onChangeEmail(person) }}>Изменить email</Button><Button onClick={() => onEdit(person)}>Редактировать</Button></>} />
    <section className="profile-panel">
      <div className="profile-summary"><div className="avatar-mark" aria-hidden="true">{person.firstName.slice(0, 1)}{person.lastName.slice(0, 1)}</div><div><h2>{person.fullName}</h2><a className="profile-email" href={`mailto:${person.email}`}>{person.email}</a></div><span className={`activity-pill${person.active ? ' activity-pill--active' : ''}`}><i />{person.active ? 'Активен' : 'Неактивен'}</span></div>
      <div className="profile-stats"><div><span>Активные задачи</span><strong>{person.activeTaskCount}</strong></div><div><span>Навыки</span><strong>{person.skills.length}</strong></div><div><span>Создан</span><strong>{new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(new Date(person.createdAt))}</strong></div></div>
      <section className="profile-skills"><h3>Навыки</h3>{person.skills.length ? <div className="skill-chip-list">{[...person.skills].sort((a, b) => a.name.localeCompare(b.name, 'ru')).map((skill) => <span key={skill.id} className="skill-chip">{skill.name}</span>)}</div> : <p className="field-hint">Навыки не указаны.</p>}</section>
      <div className="profile-secondary-actions"><Button variant="secondary" onClick={() => void reloadLatest()}>Обновить профиль</Button><Button variant="secondary" onClick={onClose}>К списку разработчиков</Button></div>
    </section>
  </>
}

export function DevelopersPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search.trim(), 300)
  const [activeOnly, setActiveOnly] = useState(false)
  const [page, setPage] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<DeveloperResponse | undefined>()
  const [emailTarget, setEmailTarget] = useState<DeveloperResponse | undefined>()
  const routeId = useParams().id
  const isDetailPath = routeId !== undefined
  const [detailReload, setDetailReload] = useState<(() => Promise<void>) | undefined>()
  const params = { activeOnly, q: debouncedSearch || undefined, page, size: PAGE_SIZE, sort: 'id,asc' }
  const developers = useDevelopers(params, !isDetailPath)
  const navigate = useNavigate()

  function closeForm() { setFormOpen(false); setEditing(undefined) }
  function openCreate() { setEditing(undefined); setFormOpen(true) }

  if (isDetailPath) return <>
    <DeveloperDetails onClose={() => navigate('/developers')} onEdit={(person) => { setEditing(person); setFormOpen(true) }} onChangeEmail={(person) => setEmailTarget(person)} onSetEmailConflictReload={setDetailReload} />
    {formOpen && editing && <DeveloperForm key={editing.id} developer={editing} onClose={closeForm} />}
    {emailTarget && <EmailForm key={emailTarget.id} developer={emailTarget} onClose={() => setEmailTarget(undefined)} onConflict={async () => { if (detailReload) await detailReload() }} />}
  </>

  return <>
    <PageHeader title="Разработчики" description="Состав команды, навыки и текущая нагрузка." actions={<Button onClick={openCreate}>Добавить разработчика</Button>} />
    <section className="list-toolbar developer-toolbar" aria-label="Поиск и фильтры разработчиков">
      <label className="search-field"><span className="search-field__icon" aria-hidden="true">⌕</span><span className="sr-only">Поиск разработчиков</span><input value={search} maxLength={100} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Имя, фамилия или email…" />{search && <button className="clear-search" onClick={() => { setSearch(''); setPage(0) }} aria-label="Очистить поиск">×</button>}</label>
      <label className="filter-toggle"><input type="checkbox" checked={activeOnly} onChange={(event) => { setActiveOnly(event.target.checked); setPage(0) }} /><span>Только активные</span></label>
      <span className="toolbar-count">{developers.data ? `${developers.data.totalElements} разработчиков` : 'Загрузка…'}</span>
    </section>
    {developers.isLoading && <div className="table-shell" aria-label="Загрузка разработчиков"><div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" /><div className="skeleton-row" /></div>}
    {developers.isError && <StatePanel tone="error" title="Не удалось загрузить разработчиков" description={normalizeError(developers.error).message} action={<Button variant="secondary" onClick={() => void developers.refetch()}>Повторить загрузку</Button>} />}
    {developers.isSuccess && developers.data.content.length === 0 && <StatePanel title={debouncedSearch ? 'Совпадений нет' : 'Разработчиков пока нет'} description={debouncedSearch ? 'Измените поисковый запрос или сбросьте фильтры.' : 'Добавьте разработчика, чтобы начать распределять задачи.'} action={debouncedSearch || activeOnly ? <Button variant="secondary" onClick={() => { setSearch(''); setActiveOnly(false) }}>Сбросить фильтры</Button> : <Button onClick={openCreate}>Добавить разработчика</Button>} />}
    {developers.data && developers.data.content.length > 0 && <>
      <div className="table-shell"><table className="data-table developer-table"><thead><tr><th scope="col">Разработчик</th><th scope="col">Статус</th><th scope="col">Навыки</th><th scope="col">Активные задачи</th><th scope="col" className="actions-column"><span className="sr-only">Действия</span></th></tr></thead><tbody>{developers.data.content.map((person) => <tr key={person.id}>
        <td data-label="Разработчик"><button className="developer-name-button" onClick={() => navigate(`/developers/${person.id}`)}><span className="developer-avatar">{person.firstName.slice(0, 1)}{person.lastName.slice(0, 1)}</span><span><strong>{person.fullName}</strong><small>{person.email}</small></span></button></td>
        <td data-label="Статус"><span className={`activity-pill${person.active ? ' activity-pill--active' : ''}`}><i />{person.active ? 'Активен' : 'Неактивен'}</span></td>
        <td data-label="Навыки"><span className="compact-skills">{person.skills.length ? [...person.skills].sort((a, b) => a.name.localeCompare(b.name, 'ru')).slice(0, 3).map((skill) => <span className="skill-chip" key={skill.id}>{skill.name}</span>) : <span className="field-hint">Нет навыков</span>}{person.skills.length > 3 && <span className="more-skills">+{person.skills.length - 3}</span>}</span></td>
        <td data-label="Активные задачи"><span className="load-count">{person.activeTaskCount}</span></td>
        <td data-label="Действия" className="row-actions"><button className="table-action" onClick={() => navigate(`/developers/${person.id}`)}>Открыть</button><button className="table-action" onClick={() => { setEditing(person); setFormOpen(true) }}>Изменить</button></td>
      </tr>)}</tbody></table></div>
      <div className="pagination"><span>Страница {developers.data.page + 1} из {Math.max(developers.data.totalPages, 1)}</span><div className="pagination__buttons"><Button variant="secondary" disabled={page === 0 || developers.isFetching} onClick={() => setPage((current) => Math.max(0, current - 1))}>Назад</Button><Button variant="secondary" disabled={developers.data.last || developers.isFetching} onClick={() => setPage((current) => current + 1)}>Далее</Button></div></div>
    </>}
    {formOpen && <DeveloperForm key={editing?.id ?? 'new'} developer={editing} onClose={closeForm} />}
    {emailTarget && <EmailForm key={emailTarget.id} developer={emailTarget} onClose={() => setEmailTarget(undefined)} onConflict={async () => { if (detailReload) await detailReload() }} />}
  </>
}
