declare module '*.css'
declare namespace JSX {
  type Element = import('react').JSX.Element
}
declare module '*.mp3' {
  const url: string
  export default url
}
