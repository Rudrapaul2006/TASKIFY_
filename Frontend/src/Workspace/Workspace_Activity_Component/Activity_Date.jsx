export const Activity_Date = (dateStr) => {
    if (!dateStr) return "Earlier"

    let date = new Date(dateStr)
    if (Number.isNaN(date.getTime())) return "Earlier"

    let now = new Date()
    let today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    let itemDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())

    let diffTime = today.getTime() - itemDay.getTime()
    let diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays <= 0) return "Today"
    if (diffDays === 1) return "1 day ago"
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) {
        let weeks = Math.floor(diffDays / 7)
        return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`
    }
    if (diffDays < 365) {
        let months = Math.floor(diffDays / 30)
        return `${months} ${months === 1 ? "month" : "months"} ago`
    }
    let years = Math.floor(diffDays / 365)
    return `${years} ${years === 1 ? "year" : "years"} ago`
}
