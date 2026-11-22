export const dateUtil = {
  toPersianDate: (timestamp: null | number | string | undefined) => {
    if (!timestamp) return '-'

    const date = new Date(timestamp)

    if (isNaN(date.valueOf())) return 'تاریخ نامعتبر'

    return `${date.toLocaleString('fa-IR', { day: 'numeric' })} ${date.toLocaleString('fa-IR', { calendar: 'persian', month: 'long' })} ${date.toLocaleString('fa-IR', { calendar: 'persian', year: 'numeric' })}`
  },

  toPersianDateTime: (timestamp: null | number | string | undefined) => {
    if (!timestamp) return '-'

    const date = new Date(timestamp)

    if (isNaN(date.valueOf())) return 'تاریخ نامعتبر'

    const dayMonth = date.toLocaleDateString('fa-IR', {
      calendar: 'persian',
      day: 'numeric',
      month: 'long',
    })

    const year = date.toLocaleDateString('fa-IR', {
      calendar: 'persian',
      year: 'numeric',
    })

    const time = date.toLocaleTimeString('fa-IR', {
      calendar: 'persian',
      hour: 'numeric',
      hour12: false,
      minute: 'numeric',
    })

    return `${dayMonth} ${year} ساعت ${time}`
  },

  toPersianTime: (timestamp: null | number | string | undefined) => {
    if (!timestamp) return '-'

    const date = new Date(timestamp)

    if (isNaN(date.valueOf())) return 'تاریخ نامعتبر'

    return date.toLocaleTimeString('fa-IR', {
      calendar: 'persian',
      hour: 'numeric',
      hour12: false,
      minute: 'numeric',
    })
  },
}
