/** Text that components say by themselves. Pass translations to `DesignProvider strings`. */
export interface UiStrings {
  cropPreview: string;
  cropMove: string;
  cropResize: string;
  cropX: string;
  cropY: string;
  cropWidth: string;
  cropHeight: string;
  cropZoom: string;
  cropApply: string;
  imageLoadFailed: string;
  imagePreview: string;
  imageChoose: string;
  imageReplace: string;
  imageRemove: string;
  imageDrop: string;
  imageCrop: string;
  imageCropFailed: string;
  carouselRole: string;
  carouselSlideRole: string;
  carouselSlide: string;
  carouselSlides: string;
  carouselPrevious: string;
  carouselNext: string;
  compareImages: string;
  colorChoose: string;
  colorValue: string;
  colorHue: string;
  colorSaturation: string;
  colorBrightness: string;
  colorOpacity: string;
  colorInvalid: string;
  colorSwatches: string;
  colorEyedropper: string;
  swatchNone: string;
  attachmentReady: string;
  attachmentWaiting: string;
  attachmentUploading: string;
  attachmentProcessing: string;
  attachmentFailed: string;
  attachmentRetry: string;
  fileKindUnknown: string;
  fileKindFolder: string;
  fileKindPicture: string;
  fileKindSound: string;
  fileKindVideo: string;
  fileKindText: string;
  fileKindTable: string;
  fileKindSlides: string;
  fileKindCode: string;
  fileKindArchive: string;
  fileKindFont: string;
  chooseFiles: string;
  dropFiles: string;
  fileRejectType: string;
  fileRejectSize: string;
  fileRejectCount: string;
  fileRejectFolder: string;
  attachmentStatusName: string;
  attachmentSelected: string;
  back: string;
  breadcrumbs: string;
  /** The two buttons of a `Calendar`. `{name}` is the month, the year or the years where they go to. */
  calendarPrevious: string;
  calendarNext: string;
  /** Its title is a button that shows the months of a year, and then the years. */
  calendarWider: string;
  /** Said after the name of a day. */
  calendarToday: string;
  calendarFirst: string;
  calendarLast: string;
  calendarWeek: string;
  /** How a quarter is written. */
  quarterName: string;
  /** What is wrong with a date or a time. `{date}` is the limit. */
  dateWrong: string;
  timeWrong: string;
  /** The clocks are put forward over it. */
  timeSkipped: string;
  dateEarly: string;
  dateLate: string;
  dateOff: string;
  dateIncomplete: string;
  /** After a paste of something else. */
  dateUnreadable: string;
  /** In place of the value of a part, for people who hear the page. */
  dateEmpty: string;
  /** The button that opens a calendar or a list of times. */
  dateChoose: string;
  timeChoose: string;
  /** Beside the calendar: the choices of the app, such as "Tomorrow", and the time of the day. */
  datePresets: string;
  dateTime: string;
  /** The two dates of a range, and what is wrong with them together. */
  dateFrom: string;
  dateTo: string;
  dateOrder: string;
  rangeChoose: string;
  /** Of a `TimeRangePicker`. `{length}` is "3 hours" and `{zone}` the name of a time zone. */
  rangeLast: string;
  rangeTooLong: string;
  rangeApply: string;
  rangeBack: string;
  rangeForward: string;
  rangeLive: string;
  timeZoneNote: string;
  /** Of a `SlotPicker`. `{count}` is how many, and `{date}` the day. */
  slotsFound: string;
  slotsNew: string;
  slotsEmpty: string;
  slotTaken: string;
  /** The chosen one, when it is not among the times in view. */
  slotChosen: string;
  /** What is wrong when the chosen one is taken. */
  slotGone: string;
  /** The fields of a `RecurrenceEditor`. */
  repeat: string;
  repeatNever: string;
  repeatCustom: string;
  repeatInterval: string;
  repeatOn: string;
  repeatEnd: string;
  repeatEndNever: string;
  repeatEndDay: string;
  repeatEndCount: string;
  repeatLastDay: string;
  repeatCount: string;
  /** Its sentence. The first four are for each one, and the next four for `{count}` of them. */
  repeatDaily: string;
  repeatWeekly: string;
  repeatMonthly: string;
  repeatYearly: string;
  repeatDays: string;
  repeatWeeks: string;
  repeatMonths: string;
  repeatYears: string;
  /** `{rule}` is the sentence so far. `{days}` are weekdays, or a date in a year. */
  repeatAtDays: string;
  repeatAtDay: string;
  repeatAtLastDay: string;
  repeatAtPlace: string;
  /** The places in `repeatAtPlace`, and the days to choose: "the second Tuesday". */
  repeatPlace: string;
  repeatDay: string;
  placeFirst: string;
  placeSecond: string;
  placeThird: string;
  placeFourth: string;
  placeFifth: string;
  placeLast: string;
  repeatUntil: string;
  repeatTimes: string;
  repeatNext: string;
  repeatNoNext: string;
  /** About the parts of a rule that the editor does not know. */
  repeatOthers: string;
  repeatOthersRemove: string;
  cancel: string;
  /** `{count}` and `{max}` are replaced by numbers. */
  characterCount: string;
  /** The same without a limit. Not "12 characters", or a language needs another word for one. */
  characterTotal: string;
  /** What people hear when the keyboard is in the plot of a chart. The others follow it when the chart can do that. */
  chartHint: string;
  chartHintUpDown: string;
  chartHintLeftRight: string;
  chartHintRange: string;
  chartHintSelect: string;
  /** Said by a chart: "From 07:00 to 09:00". */
  chartRange: string;
  /** Beside a value that still changes, as the hour that is not over. */
  chartIncomplete: string;
  /** Beside the place that is chosen, for people who hear the page. */
  chartSelected: string;
  /** In place of a chart, when the app says nothing better. */
  chartEmpty: string;
  chartFailed: string;
  /** The last slice of a `PieChart` and the last series of a chart with too many. */
  chartOther: string;
  /** The button beside a chart: the other one is `showChart`. */
  showChart: string;
  showTable: string;
  /** The first column of the table of a chart. */
  chartTime: string;
  /** A column of the table of a `PieChart`: how much of the whole. */
  chartShare: string;
  /** Of a `FunnelChart`. `{share}` is a percentage. The other two are columns of its table. */
  funnelFromPrevious: string;
  funnelPrevious: string;
  funnelFirst: string;
  /** The buttons of a `BarList`: `{name}` is the thing in the row. */
  includeOnly: string;
  leaveOut: string;
  /** Under a `BarList` with a `limit`. `{count}` is how many there are. */
  showAllItems: string;
  showFewerItems: string;
  /** The mark of a value outside its range. */
  rangeCritical: string;
  rangeHigh: string;
  rangeLow: string;
  /** Said by a `RangeIndicator`: "normal from 60 to 80". */
  rangeNormal: string;
  /** The same with one limit: "normal from 60", "normal up to 80". */
  rangeNormalFrom: string;
  rangeNormalTo: string;
  rangeTarget: string;
  /** A change, for people who hear the page. `{change}` is the number and `{period}` what it is compared with. */
  trendAgainst: string;
  /** The menu and the handles of a panel in a `PanelGrid`. */
  panelMenu: string;
  panelMove: string;
  panelMoveDown: string;
  panelMoveLeft: string;
  panelMoveRight: string;
  panelMoveUp: string;
  /** Said after each step. */
  panelPlace: string;
  panelResize: string;
  panelLower: string;
  panelNarrower: string;
  panelTaller: string;
  panelWider: string;
  /** Under a `CheckboxGroup` that is `required` and has nothing on. */
  chooseAtLeastOne: string;
  clear: string;
  close: string;
  closeSidebar: string;
  /** The name of a `CommandPalette`. */
  commandPalette: string;
  commandSearch: string;
  /** The list of headings beside a long text. */
  contents: string;
  /** What a `CopyButton` says after the press. */
  copied: string;
  copy: string;
  copyFailed: string;
  /** The last row of a `Combobox` that takes own values. */
  createOption: string;
  /** The page that is open, in a `Pagination` without a known last page. */
  currentPage: string;
  /** The buttons of a number field: the other one is `increase`. */
  decrease: string;
  details: string;
  /** Takes a `Banner` away. */
  dismiss: string;
  /** The button of an `InfoTip`. `{name}` is replaced by what it explains. */
  explain: string;
  forward: string;
  hideDetails: string;
  /** The arrow in a `Combobox`: the other one is `showOptions`. */
  hideOptions: string;
  hideSidebar: string;
  history: string;
  increase: string;
  /** The names of keys, on the keys and for people who hear the page. A Mac shows signs. */
  keyAlt: string;
  keyBackspace: string;
  keyCommand: string;
  keyControl: string;
  keyDelete: string;
  keyDown: string;
  keyEnter: string;
  keyEscape: string;
  keyLeft: string;
  keyOption: string;
  keyRight: string;
  keyShift: string;
  keySpace: string;
  keyTab: string;
  keyUp: string;
  loading: string;
  /** In place of a value, when the selected things have different ones. */
  mixed: string;
  /** The menu with the actions that have no room in a toolbar. */
  more: string;
  /** Behind the last picture of an `AvatarGroup`. `{count}` is a number. */
  moreItems: string;
  /** The half of a `SplitButton` with the menu. */
  moreOptions: string;
  /** After the words of a `Link` that is `external`. */
  newWindow: string;
  /** In a `QuickLook`: the other one is `previousItem`. */
  nextItem: string;
  /** The links of a `Pagination`: the other one is `previousPage`. */
  nextPage: string;
  /** `{text}` is what people searched for. */
  noMatches: string;
  noOptions: string;
  /** What a screen reader calls the field for a new name of something in a `CollectionGrid`. */
  itemName: string;
  /** In a `Table` without rows, when the app says nothing better. */
  noRows: string;
  /** The place on the screen with every `toast`. F6 goes there. */
  notifications: string;
  /** For people who hear the page, in place of a dash. */
  noValue: string;
  /** What a screen reader calls a number field. */
  numberField: string;
  /** The words of the fields that hide, check or split what people type, in one block. */
  /** On the button of a `PasswordField`, where a design shows a word and no icon. */
  reveal: string;
  conceal: string;
  /** The names of the buttons. `{name}` is the label of the field. */
  revealName: string;
  concealName: string;
  copyName: string;
  renewName: string;
  /** Said after the press. */
  revealed: string;
  concealed: string;
  renewed: string;
  renewFailed: string;
  /** In place of the label, when a field has none that is text. */
  password: string;
  secret: string;
  capsLock: string;
  passwordStrength: string;
  /** Behind a rule for a password, for people who do not see its icon. */
  ruleMet: string;
  ruleNotMet: string;
  /** One box of an `OtpField`. */
  codePlace: string;
  /** Said by a `TagInput`. */
  tagsAdded: string;
  tagRemoved: string;
  /** Why it did not take a tag. */
  tagRepeated: string;
  tagLimit: string;
  /** What is wrong with these tags. */
  tagWrong: string;
  /** After the first Backspace, which only marks the last tag. */
  tagMarked: string;
  /** Opens an `InlineEdit`. */
  editName: string;
  save: string;
  saving: string;
  /** In an `InlineEdit`, when the app says nothing better. */
  saveFailed: string;
  /** Above an `ErrorSummary`. */
  errorSummary: string;
  /** After the label of a field that may stay empty. */
  optional: string;
  /** Said after a search. Not "12 results", or a language needs another word for one. */
  optionCount: string;
  pageOf: string;
  /** What a screen reader calls a `Pagination`. */
  pages: string;
  /** In place of an `Image` that did not come. */
  pictureMissing: string;
  previousItem: string;
  previousPage: string;
  /** The second handle of a range. `{label}` is the name of the slider. */
  rangeEnd: string;
  /** The first handle of a range. `{label}` is the name of the slider. */
  rangeStart: string;
  /** The commands that people used last. */
  recent: string;
  /** The cross of a `Tag`. `{name}` is replaced by its words. */
  remove: string;
  resizeDetails: string;
  resizeSidebar: string;
  retry: string;
  /** In the search field of a `CommandPalette`, when it shows the list of one command. */
  search: string;
  /** In a list that a server fills. */
  searchFailed: string;
  /** The box above a `CheckboxGroup` that switches all of them. */
  selectAll: string;
  /** The words of `./table`, `./list` and `./tree`, and of what stands around them, in one block. */
  columns: string;
  /** The menu of a column. `{name}` is what stands above it. */
  columnOptions: string;
  columnSmaller: string;
  columnLarger: string;
  sortUp: string;
  sortDown: string;
  hideColumn: string;
  freezeColumn: string;
  releaseColumn: string;
  /** Goes back to how it was made. */
  resetAll: string;
  /** The box of a row. The name of the row comes behind it. */
  selectRow: string;
  /** Not "12 selected", or a language needs another word for one. */
  selectedCount: string;
  /** When also what is not on the screen is chosen. */
  selectedOfTotal: string;
  /** How many of the chosen ones a filter hides. */
  selectedElsewhere: string;
  /** Chooses more than what is on the screen. */
  selectEverything: string;
  clearSelection: string;
  /** Opens a row, a group or a branch. The name comes behind it. */
  expand: string;
  loadMore: string;
  loadFailed: string;
  /** Of a cell that people edited. */
  notSaved: string;
  asyncEmpty: string;
  asyncError: string;
  asyncReady: string;
  asyncStale: string;
  discardChanges: string;
  fieldArrayAdd: string;
  fieldArrayRemove: string;
  fieldArrayRemoveButton: string;
  navRailCount: string;
  navRailMore: string;
  floatingPanelName: string;
  panelMinimize: string;
  panelRestore: string;
  saveChanges: string;
  saveComplete: string;
  changesNotSaved: string;
  shortcutSheet: string;
  shortcutSearch: string;
  shortcutEmpty: string;
  stepProgress: string;
  stepComplete: string;
  stepInvalid: string;
  shortcutResults: string;
  navRailCurrent: string;
  steps: string;
  unsavedChanges: string;
  unsavedCount: string;
  /** The button to drag by, which also opens a menu that does the same. */
  moveName: string;
  moveUp: string;
  moveDown: string;
  /** Beside each other: to the start of the line. */
  moveStart: string;
  moveEnd: string;
  moveFirst: string;
  moveLast: string;
  /** The menu with the branches of a `Tree`. */
  moveInside: string;
  moveOut: string;
  /** Said after a move. */
  moved: string;
  filterAdd: string;
  filterClear: string;
  filterApply: string;
  filterEdit: string;
  filterIs: string;
  filterIsNot: string;
  filterAnyOf: string;
  filterNoneOf: string;
  filterContains: string;
  filterNotContains: string;
  filterMore: string;
  filterLess: string;
  filterEmpty: string;
  filterNotEmpty: string;
  /** In place of the value of a filter that has none yet. */
  filterNoValue: string;
  /** Of a `FacetList`. */
  exclude: string;
  views: string;
  viewSave: string;
  viewSaveNew: string;
  /** Behind the name of a view with other filters than it was saved with. */
  viewChanged: string;
  viewReset: string;
  viewName: string;
  viewRename: string;
  viewDelete: string;
  viewShare: string;
  viewMenu: string;
  displayOptions: string;
  displayLayout: string;
  displayGroup: string;
  displayOrder: string;
  displayAscending: string;
  displayDescending: string;
  displayProperties: string;
  displayNone: string;
  resizePane: string;
  statusBar: string;
  /** Of a message in a `List`. People who see it see a mark. */
  unread: string;
  /** The other way from `expand`, for a list that became longer. */
  showLess: string;
  showDetails: string;
  showOptions: string;
  showSidebar: string;
  /** The links of a website, on a phone. */
  siteMenu: string;
  /** What a screen reader calls the links in the header of a website. It says "navigation" itself. */
  siteNavigation: string;
  skipToContent: string;
  /** The words of a `StatusIcon` without its own. */
  statusActive: string;
  statusBacklog: string;
  statusCancelled: string;
  statusDone: string;
  statusFailed: string;
  statusLate: string;
  statusOff: string;
  statusOk: string;
  statusReview: string;
  statusTodo: string;
  /** What a colour means, for people who do not see it. */
  toneDanger: string;
  toneInfo: string;
  toneSuccess: string;
  toneWarning: string;
  /** `{text}` is replaced by the word that the user must type. */
  typeToConfirm: string;
  /** An amount out of a whole, such as 512 of 640. */
  ofTotal: string;
  /** The toolbar with what changes how a page shows its data, such as a filter. */
  viewOptions: string;
}

export const englishStrings: UiStrings = {
  cropPreview: 'Picture to crop',
  cropMove: 'Move crop frame',
  cropResize: 'Resize crop frame',
  cropX: 'Crop left edge',
  cropY: 'Crop top edge',
  cropWidth: 'Crop width',
  cropHeight: 'Crop height',
  cropZoom: 'Crop zoom',
  cropApply: 'Apply crop',
  imageLoadFailed: 'The picture could not be loaded.',
  imagePreview: 'Picture',
  imageChoose: 'Choose a picture',
  imageReplace: 'Replace picture',
  imageRemove: 'Remove',
  imageDrop: 'Drop a picture here',
  imageCrop: 'Crop picture',
  imageCropFailed: 'The picture could not be cropped.',
  carouselRole: 'carousel',
  carouselSlideRole: 'slide',
  carouselSlide: '{index} of {total}',
  carouselSlides: 'Slides',
  carouselPrevious: 'Previous slide',
  carouselNext: 'Next slide',
  compareImages: 'Reveal the second image',
  colorChoose: 'Choose a colour',
  colorValue: 'Colour value',
  colorHue: 'Hue',
  colorSaturation: 'Saturation',
  colorBrightness: 'Brightness',
  colorOpacity: 'Opacity',
  colorInvalid: 'Enter a colour in hex, rgb, hsl or oklch.',
  colorSwatches: 'Named colours',
  colorEyedropper: 'Pick a colour from the screen',
  swatchNone: 'No colour',
  attachmentReady: 'Ready',
  attachmentWaiting: 'Waiting',
  attachmentUploading: 'Uploading',
  attachmentProcessing: 'Processing',
  attachmentFailed: 'Upload failed',
  attachmentRetry: 'Retry {name}',
  fileKindUnknown: 'Unknown file',
  fileKindFolder: 'Folder',
  fileKindPicture: 'Picture',
  fileKindSound: 'Sound',
  fileKindVideo: 'Video',
  fileKindText: 'Text',
  fileKindTable: 'Table',
  fileKindSlides: 'Slides',
  fileKindCode: 'Code',
  fileKindArchive: 'Archive',
  fileKindFont: 'Font',
  chooseFiles: 'Choose files',
  dropFiles: 'Drop files here',
  fileRejectType: 'This kind of file is not accepted.',
  fileRejectSize: 'This file is too large.',
  fileRejectCount: 'Choose only one file.',
  fileRejectFolder: 'This folder could not be accepted.',
  attachmentStatusName: '{status} {name}',
  attachmentSelected: 'Selected',
  back: 'Back',
  breadcrumbs: 'Breadcrumbs',
  calendarPrevious: 'Previous: {name}',
  calendarNext: 'Next: {name}',
  calendarWider: '{name}, show a longer period',
  calendarToday: 'today',
  calendarFirst: 'first day',
  calendarLast: 'last day',
  calendarWeek: 'Week {number}',
  quarterName: 'Q{quarter} {year}',
  dateWrong: 'This date does not exist',
  timeWrong: 'This time does not exist',
  timeSkipped: 'This time does not exist: the clocks go forward over it',
  dateEarly: 'Choose {date} or later',
  dateLate: 'Choose {date} or earlier',
  dateOff: 'This one is not possible',
  dateIncomplete: 'Fill in every part',
  dateUnreadable: '“{text}” is not a date or a time',
  dateEmpty: 'empty',
  dateChoose: 'Choose a date',
  timeChoose: 'Choose a time',
  datePresets: 'Quick choices',
  dateTime: 'Time',
  dateFrom: 'From',
  dateTo: 'To',
  dateOrder: 'The end is before the start',
  rangeChoose: 'Choose a period',
  rangeLast: 'Last {length}',
  rangeTooLong: 'Choose at most {length}',
  rangeApply: 'Apply',
  rangeBack: 'Earlier',
  rangeForward: 'Later',
  rangeLive: 'Live',
  timeZoneNote: 'Times in {zone}',
  slotsFound: 'Free times on {date}: {count}',
  slotsNew: 'Show new times: {count}',
  slotsEmpty: 'No free times',
  slotTaken: 'No longer free',
  slotChosen: 'You chose {time}',
  slotGone: 'The time that you chose is no longer free',
  repeat: 'Repeat',
  repeatNever: 'Never',
  repeatCustom: 'In another way',
  repeatInterval: 'Every',
  repeatOn: 'On',
  repeatEnd: 'Ends',
  repeatEndNever: 'Never',
  repeatEndDay: 'On a day',
  repeatEndCount: 'After a number of times',
  repeatLastDay: 'The last day',
  repeatCount: 'times',
  repeatDaily: 'Every day',
  repeatWeekly: 'Every week',
  repeatMonthly: 'Every month',
  repeatYearly: 'Every year',
  repeatDays: 'Every {count} days',
  repeatWeeks: 'Every {count} weeks',
  repeatMonths: 'Every {count} months',
  repeatYears: 'Every {count} years',
  repeatAtDays: '{rule} on {days}',
  repeatAtDay: '{rule} on day {day}',
  repeatAtLastDay: '{rule} on the last day',
  repeatAtPlace: '{rule} on the {place} {weekday}',
  repeatPlace: 'The {place} {weekday}',
  repeatDay: 'Day {day}',
  placeFirst: 'first',
  placeSecond: 'second',
  placeThird: 'third',
  placeFourth: 'fourth',
  placeFifth: 'fifth',
  placeLast: 'last',
  repeatUntil: '{rule}, until {date}',
  repeatTimes: '{rule}, {count} times',
  repeatNext: 'Next: {dates}',
  repeatNoNext: 'There are no more dates',
  repeatOthers: 'This rule also says “{text}”. It stays in it, but it cannot be changed here.',
  repeatOthersRemove: 'Remove that part',
  cancel: 'Cancel',
  characterCount: '{count} of {max} characters',
  characterTotal: 'Characters: {count}',
  chartHint: 'Arrow keys go through the values.',
  chartHintUpDown: 'Up and down choose one series.',
  chartHintLeftRight: 'Left and right choose one series.',
  chartHintRange: 'Shift and an arrow choose a part, and Enter takes it.',
  chartHintSelect: 'Enter selects the value.',
  chartRange: 'From {from} to {to}',
  chartIncomplete: 'not complete yet',
  chartSelected: 'selected',
  chartEmpty: 'No data',
  chartFailed: 'The data could not be loaded',
  chartOther: 'Other',
  showChart: 'View as chart',
  showTable: 'View as table',
  chartTime: 'Time',
  chartShare: 'Share',
  funnelFromPrevious: '{share} of the step before',
  funnelPrevious: 'Of the step before',
  funnelFirst: 'Of the first step',
  includeOnly: 'Only {name}',
  leaveOut: 'Without {name}',
  showAllItems: 'Show all {count}',
  showFewerItems: 'Show fewer',
  rangeCritical: 'Critical',
  rangeHigh: 'High',
  rangeLow: 'Low',
  rangeNormal: 'normal from {low} to {high}',
  rangeNormalFrom: 'normal from {low}',
  rangeNormalTo: 'normal up to {high}',
  rangeTarget: 'target {target}',
  trendAgainst: '{change} against {period}',
  panelMenu: 'Options of {name}',
  panelMove: 'Move {name}',
  panelMoveDown: 'Move down',
  panelMoveLeft: 'Move left',
  panelMoveRight: 'Move right',
  panelMoveUp: 'Move up',
  panelPlace: '{name}: column {column}, row {row}, {width} wide, {height} high',
  panelResize: 'Resize {name}',
  panelLower: 'Lower',
  panelNarrower: 'Narrower',
  panelTaller: 'Taller',
  panelWider: 'Wider',
  chooseAtLeastOne: 'Choose at least one.',
  clear: 'Clear',
  close: 'Close',
  closeSidebar: 'Close sidebar',
  commandPalette: 'Commands',
  commandSearch: 'Search for a command',
  contents: 'On this page',
  copied: 'Copied',
  copy: 'Copy',
  copyFailed: 'Could not copy',
  createOption: 'Add “{text}”',
  currentPage: 'Page {page}',
  decrease: 'Decrease',
  details: 'Details',
  dismiss: 'Dismiss',
  explain: 'About {name}',
  forward: 'Forward',
  hideDetails: 'Hide details',
  hideOptions: 'Hide options',
  hideSidebar: 'Hide sidebar',
  history: 'History',
  increase: 'Increase',
  keyAlt: 'Alt',
  keyBackspace: 'Backspace',
  keyCommand: 'Command',
  keyControl: 'Ctrl',
  keyDelete: 'Delete',
  keyDown: 'Down',
  keyEnter: 'Enter',
  keyEscape: 'Esc',
  keyLeft: 'Left',
  keyOption: 'Option',
  keyRight: 'Right',
  keyShift: 'Shift',
  keySpace: 'Space',
  keyTab: 'Tab',
  keyUp: 'Up',
  loading: 'Loading',
  mixed: 'Mixed',
  more: 'More actions',
  moreItems: '{count} more',
  moreOptions: 'More options',
  newWindow: 'opens in a new window',
  nextItem: 'Next',
  nextPage: 'Next page',
  noMatches: 'Nothing found for “{text}”',
  noOptions: 'Nothing to choose',
  itemName: 'Name',
  noRows: 'Nothing here yet',
  notifications: 'Messages',
  noValue: 'No value',
  numberField: 'Number field',
  reveal: 'Show',
  conceal: 'Hide',
  revealName: 'Show {name}',
  concealName: 'Hide {name}',
  copyName: 'Copy {name}',
  renewName: 'Renew {name}',
  revealed: '{name}: visible',
  concealed: '{name}: hidden',
  renewed: '{name}: renewed',
  renewFailed: 'Could not renew this',
  password: 'password',
  secret: 'secret',
  capsLock: 'Caps Lock is on',
  passwordStrength: 'Strength',
  ruleMet: 'done',
  ruleNotMet: 'not yet',
  codePlace: 'Character {place} of {count}',
  tagsAdded: 'Added: {names}',
  tagRemoved: 'Removed: {names}',
  tagRepeated: '“{text}” is there already',
  tagLimit: 'No more than {count}',
  tagWrong: '{names}: {reason}',
  tagMarked: '{name}: press Backspace again to remove it',
  editName: 'Edit {name}',
  save: 'Save',
  saving: 'Saving',
  saveFailed: 'Could not save this',
  errorSummary: 'Some answers are not right yet',
  optional: 'optional',
  optionCount: 'Results: {count}',
  pageOf: 'Page {page} of {count}',
  pages: 'Pages',
  pictureMissing: 'This picture could not be loaded',
  previousItem: 'Previous',
  previousPage: 'Previous page',
  rangeEnd: '{label}, end',
  rangeStart: '{label}, start',
  recent: 'Recent',
  remove: 'Remove {name}',
  resizeDetails: 'Resize details',
  resizeSidebar: 'Resize sidebar',
  retry: 'Try again',
  search: 'Search',
  searchFailed: 'The search did not work',
  selectAll: 'Select all',
  columns: 'Columns',
  columnOptions: 'Options for {name}',
  columnSmaller: 'Narrower',
  columnLarger: 'Wider',
  sortUp: 'Sort ascending',
  sortDown: 'Sort descending',
  hideColumn: 'Hide',
  freezeColumn: 'Keep in view',
  releaseColumn: 'Do not keep in view',
  resetAll: 'Reset',
  selectRow: 'Select',
  selectedCount: 'Selected: {count}',
  selectedOfTotal: 'Selected: all {count}',
  selectedElsewhere: 'Not in this view: {count}',
  selectEverything: 'Select all {count}',
  clearSelection: 'Clear selection',
  expand: 'Show more',
  loadMore: 'Load more',
  loadFailed: 'Could not load this',
  notSaved: 'Not saved: {reason}',
  asyncEmpty: 'Nothing here yet',
  asyncError: 'Could not load content',
  asyncReady: 'Content ready',
  asyncStale: 'This content may be out of date',
  discardChanges: 'Discard changes',
  fieldArrayAdd: 'Add',
  fieldArrayRemove: 'Remove {name}',
  fieldArrayRemoveButton: 'Remove',
  navRailCount: '{name}, {count}',
  navRailMore: 'More',
  floatingPanelName: 'panel',
  panelMinimize: 'Minimize panel',
  panelRestore: 'Restore panel',
  saveChanges: 'Save changes',
  saveComplete: 'Saved',
  changesNotSaved: 'Changes were not saved',
  shortcutSheet: 'Keyboard shortcuts',
  shortcutSearch: 'Search shortcuts',
  shortcutEmpty: 'No shortcuts found',
  stepProgress: 'Step {step} of {total}',
  stepComplete: 'Complete',
  stepInvalid: 'Has errors',
  shortcutResults: 'Shortcuts found: {count}',
  navRailCurrent: 'Current page: {name}',
  steps: 'Steps',
  unsavedChanges: 'Unsaved changes',
  unsavedCount: 'Unsaved changes: {count}',
  moveName: 'Move {name}',
  moveUp: 'Move up',
  moveDown: 'Move down',
  moveStart: 'Move back',
  moveEnd: 'Move forward',
  moveFirst: 'Move to the start',
  moveLast: 'Move to the end',
  moveInside: 'Move into',
  moveOut: 'Move out one level',
  moved: '{name}: place {place} of {count}',
  filterAdd: 'Filter',
  filterClear: 'Clear filters',
  filterApply: 'Apply',
  filterEdit: 'Change the filter {name}',
  filterIs: 'is',
  filterIsNot: 'is not',
  filterAnyOf: 'is any of',
  filterNoneOf: 'is none of',
  filterContains: 'contains',
  filterNotContains: 'does not contain',
  filterMore: 'is more than',
  filterLess: 'is less than',
  filterEmpty: 'is empty',
  filterNotEmpty: 'is not empty',
  filterNoValue: 'choose a value',
  exclude: 'Not {name}',
  views: 'Views',
  viewSave: 'Save view',
  viewSaveNew: 'Save as a new view',
  viewChanged: 'changed',
  viewReset: 'Undo changes',
  viewName: 'Name of the view',
  viewRename: 'Rename',
  viewDelete: 'Delete',
  viewShare: 'Copy link',
  viewMenu: 'Options for {name}',
  displayOptions: 'Display',
  displayLayout: 'Layout',
  displayGroup: 'Group by',
  displayOrder: 'Order by',
  displayAscending: 'Ascending',
  displayDescending: 'Descending',
  displayProperties: 'Show',
  displayNone: 'Nothing',
  resizePane: 'Size of {name}',
  statusBar: 'Status',
  unread: 'Unread',
  showLess: 'Show less',
  showDetails: 'Show details',
  showOptions: 'Show options',
  showSidebar: 'Show sidebar',
  siteMenu: 'Menu',
  siteNavigation: 'Main',
  skipToContent: 'Skip to content',
  statusActive: 'In progress',
  statusBacklog: 'Backlog',
  statusCancelled: 'Cancelled',
  statusDone: 'Done',
  statusFailed: 'Failed',
  statusLate: 'Late',
  statusOff: 'Off',
  statusOk: 'OK',
  statusReview: 'In review',
  statusTodo: 'To do',
  toneDanger: 'Problem',
  toneInfo: 'Information',
  toneSuccess: 'Success',
  toneWarning: 'Warning',
  typeToConfirm: 'Type “{text}” to confirm',
  ofTotal: '{value} of {total}',
  viewOptions: 'View options',
};
