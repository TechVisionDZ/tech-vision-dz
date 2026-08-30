interface PostgrestErrorShape {
  code?: string
  message?: string
  details?: string
  hint?: string
}

export function toAdminErrorText(error: unknown): string {
  if (error && typeof error === 'object') {
    const shape = error as PostgrestErrorShape
    if (shape.code) {
      if (shape.code === '23505') {
        return 'قيمة مكررة: الرابط (slug) أو الاسم مستخدم من قبل ويجب أن يكون الرابط فريداً لكل لغة. جرّب قيمة أخرى.'
      }
      if (shape.code === '23503') {
        return 'لا يمكن إتمام العملية: العنصر مرتبط ببيانات أخرى (مثل مقالات). يمكنك تعطيله بدلاً من حذفه.'
      }
      if (shape.code === '42501') {
        return 'لا تملك صلاحية تنفيذ هذه العملية.'
      }
    }
    if (typeof shape.message === 'string' && shape.message.trim() !== '') {
      return shape.message
    }
    if (shape.code) {
      return `خطأ في قاعدة البيانات (${shape.code})`
    }
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'حدث خطأ غير متوقع'
}