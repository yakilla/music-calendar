import { Component, type ReactNode } from 'react'

/** Вместо пустого экрана показывает сообщение, если записи не открылись */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <p role="alert">
        Не получилось открыть записи. Закройте приложение и откройте снова. Иконку с экрана
        «Домой» не удаляйте: вместе с ней удалятся записи.
      </p>
    )
  }
}
