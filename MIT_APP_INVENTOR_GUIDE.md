# Orthodontic Patient Tracker — MIT App Inventor Complete Beginner's Guide

> **Companion document** to the fully-working Expo/React Native build in this project.
> This guide walks a first-time MIT App Inventor user through building the same orthodontic patient tracker, step by step, from **zero coding experience**.
> Read it **top-to-bottom, once**. Don't jump around — the steps build on each other.
>
> Credits: built with **Emergent**. Clinical concept: **Dr. Sukrit**.

---

## 0. Before You Start

### 0.1 What you'll need
1. A computer with Chrome or Firefox.
2. A free **Google account**.
3. An Android phone **or** the Android emulator (called "aiStarter").
4. The **MIT AI2 Companion** app installed on your phone from the Play Store (for live testing).

### 0.2 Open MIT App Inventor
1. Open your browser and go to **https://appinventor.mit.edu** .
2. Click the orange **"Create Apps!"** button in the top-right.
3. Sign in with your Google account and accept the terms.
4. You'll see a dashboard called **My Projects**.
5. Click **Projects → Start new project**.
6. Name it **OrthoTracker** (no spaces) and click **OK**.
7. You now see the **Designer view**. The big layout in the middle is your phone screen. On the left is the **Palette** (ingredients). On the right are **Components**, **Media**, and **Properties** panels.

### 0.3 Renaming anything (you'll do this a lot)
- In the **Components** panel (right side), click the component you want to rename.
- Click the **Rename** button at the bottom of that panel.
- Type the new name. No spaces. Use CamelCase (example: `BtnSave`).

### 0.4 Two views you'll switch between
- **Designer** → the visual layout (top-right button).
- **Blocks** → the logic (top-right button, to the right of Designer).

### 0.5 How "data" will be stored
MIT App Inventor has a built-in offline database called **TinyDB**. Every patient will be saved into TinyDB as a **list of values**. We'll use a single "tag" (key) called `patients` to store all patient records, and a separate tag called `editLogs_<id>` for each patient's edit history. No internet, no server.

---

## 1. The App's Screens (what you will build)

You'll create **six screens**:

| # | Screen name        | Purpose                                                               |
|---|--------------------|-----------------------------------------------------------------------|
| 1 | `Screen1` (Home)   | Search, patient list, Add Patient, Import/Export, About shortcuts   |
| 2 | `AddPatient`       | Form to create a new patient                                        |
| 3 | `PatientProfile`   | View a saved patient + add reviews + edit                           |
| 4 | `EditPatient`      | Edit existing patient + history                                     |
| 5 | `ImportExport`     | Backup / restore all data                                           |
| 6 | `About`            | Creator info (Emergent, Dr. Sukrit)                                 |

To add a new screen: top menu → **Add Screen…** → type the name → **OK**.
To switch screens while designing: top menu → **Screen1 ▾** → pick one.

---

## 2. SCREEN 1 — Home ("Screen1")

### 2.1 Component design (what to rename things to)

Drag each item from the **Palette** onto the **Viewer** (the phone screen). After dropping, use the **Rename** button to change its name.

| # | Palette category        | Component         | Rename to              | Purpose                                  |
|---|-------------------------|-------------------|------------------------|------------------------------------------|
| 1 | User Interface          | Label             | `LblTitle`             | "Orthodontic Patient Tracker" headline   |
| 2 | Layout                  | HorizontalArrangement | `RowSearch`        | Holds search box + clear icon            |
| 3 | User Interface          | TextBox           | `TxtSearch`            | The search input                         |
| 4 | User Interface          | ListView          | `LvSuggestions`        | Autocomplete suggestions (hidden)        |
| 5 | User Interface          | Button            | `BtnAddPatient`        | "+ Add Patient"                          |
| 6 | Layout                  | HorizontalArrangement | `RowQuick`          | Holds the two quick cards                |
| 7 | User Interface          | Button            | `BtnImportExport`      | "Import / Export" card                   |
| 8 | User Interface          | Button            | `BtnAbout`             | "About" card                             |
| 9 | User Interface          | Label             | `LblAllPatients`       | "All Patients" section header            |
| 10| User Interface          | ListView          | `LvPatients`           | Scrollable list of all saved patients    |
| 11| Storage (non-visible)   | TinyDB            | `DB`                   | Offline storage                          |
| 12| Social (non-visible)    | Notifier          | `Notifier1`            | Alerts / confirmations                   |

### 2.2 UI layout (drag-and-drop instructions)

1. Click **Screen1** in the Components panel. In the **Properties** panel set:
   - `AlignHorizontal` = **Center**
   - `BackgroundColor` = **White**
   - `Scrollable` = **checked**
   - `Title` = `OrthoTracker`
2. **Drag `Label`** (from *Palette → User Interface*) to the top. Rename to `LblTitle`. In Properties, set:
   - `Text` = `Orthodontic Patient Tracker`
   - `FontSize` = `22`
   - `FontBold` = **checked**
3. **Drag `HorizontalArrangement`** (*Palette → Layout*) below the label. Rename to `RowSearch`. In Properties set `Width` = *Fill parent*.
4. **Drop a `TextBox`** inside `RowSearch`. Rename to `TxtSearch`. In Properties set:
   - `Hint` = `Search patients by name…`
   - `Width` = *Fill parent*
5. **Drop a `ListView`** BELOW `RowSearch`. Rename to `LvSuggestions`. In Properties set:
   - `Visible` = **unchecked** (we show/hide it with blocks)
   - `Height` = `150 pixels`
6. **Drop a `Button`** below the suggestions list. Rename to `BtnAddPatient`. Set:
   - `Text` = `+ Add Patient`
   - `BackgroundColor` = **Dark Gray** (or any you like)
   - `TextColor` = **White**
   - `Width` = *Fill parent*
7. **Drop a `HorizontalArrangement`** below the button. Rename to `RowQuick`. Set `Width` = *Fill parent*.
8. **Inside `RowQuick`**, drop **two `Button`s** side by side:
   - First: rename to `BtnImportExport`, `Text` = `Import / Export`
   - Second: rename to `BtnAbout`, `Text` = `About`
9. **Drop a `Label`** below `RowQuick`. Rename to `LblAllPatients`, set `Text` = `ALL PATIENTS`, `FontBold` = **checked**.
10. **Drop a `ListView`** below it. Rename to `LvPatients`. Set `Height` = *Fill parent* and `Width` = *Fill parent*.
11. From the **Palette → Storage** section, **drag `TinyDB` onto the screen**. It lands in the "Non-visible components" area at the bottom. Rename to `DB`.
12. From **Palette → Social**, **drag `Notifier` onto the screen**. Rename to `Notifier1`.

Your Home screen is done visually.

### 2.3 Logic (Blocks) — numbered steps

Switch to the **Blocks** view (top-right). On the left you'll see a tree — your components are there. Each component, when clicked, shows its **event blocks (yellow)**, **method blocks (purple)**, and **property blocks (green)**.

We'll use two helper variables:
- `global allPatients` — the full list of patients (a list of dictionaries).
- `global filtered` — the list currently shown in the suggestions.

> **Where to find each block:** Click the component name on the left to expand its drawer. Scroll through the blocks — **when.*** are events, **call.*** are methods, **set/get** are properties. The **Built-in** drawers at the very top (Control, Logic, Math, Text, Lists, Dictionaries, Variables, Procedures) contain generic blocks.

#### Steps:

1. **Initialise two lists.** From the **Variables** drawer, drag `initialize global name to` twice. Rename the first to `allPatients`. Slot a **create empty list** block (from Lists) into its socket. Do the same for `filtered`.

2. **When Screen1 opens, load the list.**
   - From `Screen1`, drag `when Screen1.Initialize` (yellow).
   - Inside it:
     1. `set global allPatients to` → `call DB.GetValue` with `tag = "patients"` and `valueIfTagNotThere = create empty list`.
     2. `call LvPatients.Elements to` → a **procedure call** named `NamesFrom` (we'll define it next) with argument `get global allPatients`.

3. **Create a helper `NamesFrom` procedure.**
   - From **Procedures**, drag `to procedure do ...result`. Rename it `NamesFrom`. Add one parameter `patientList`.
   - Inside: use a **for each `p` in list `patientList`** block. Build a **result list** by taking the value of key `"name"` from each `p` using `get value for key "name" of dictionary p`. Return this new list.
   > If dictionaries seem confusing: a patient is a row with labels like `name`, `phone`, etc. `get value for key ...` pulls one label out.

4. **Search as you type (autocomplete).**
   - Drag `when TxtSearch.TextChanged` (yellow event).
   - Inside:
     1. If `length of text TxtSearch.Text` = 0 → `set LvSuggestions.Visible to false` and **stop** (use `if then else`).
     2. Else:
        - `set global filtered to` → a **new list** built by a `for each` loop: for each `p` in `allPatients`, if `contains text` of `get value for key "name"` contains `TxtSearch.Text` (both passed through `downcase`), add it.
        - `set LvSuggestions.Elements to call NamesFrom(global filtered)`.
        - `set LvSuggestions.Visible to true`.

5. **Tap a suggestion → open that patient.**
   - Drag `when LvSuggestions.AfterPicking`.
   - Inside:
     1. `set TinyDB.StoreValue` with tag `"openPatientId"` and value = `get value for key "id"` of the `p` at position `LvSuggestions.SelectionIndex` inside `global filtered`.
     2. `call open another screen screenName "PatientProfile"`.

6. **Tap a patient in the main list.**
   - `when LvPatients.AfterPicking`.
   - Inside, same as above but using the `allPatients` list and `LvPatients.SelectionIndex`.

7. **Add Patient button.**
   - `when BtnAddPatient.Click` → `open another screen "AddPatient"`.

8. **Import / Export button.** `when BtnImportExport.Click` → `open another screen "ImportExport"`.

9. **About button.** `when BtnAbout.Click` → `open another screen "About"`.

10. **Refresh list every time the screen is shown (not just first time).**
    - Drag `when Screen1.OtherScreenClosed` (fires when you come back).
    - Inside repeat step 2's body (reload `allPatients` + reset `LvPatients.Elements`).

### 2.4 Block visualisation (textual)

Read each arrow (`→`) as "plug into". Parentheses `()` show what goes inside a socket.

```
[when Screen1.Initialize do]
  → set(global allPatients) = call(DB.GetValue tag="patients" default=emptyList)
  → set(LvPatients.Elements) = call(NamesFrom patientList=get(global allPatients))

[to procedure NamesFrom (patientList) result]
  → set(local names) = emptyList
  → for each p in patientList do
       → add items to names: lookup-in-dictionary( key="name", dict=p )
  → result = names

[when TxtSearch.TextChanged do]
  → if length(TxtSearch.Text) = 0
       → set(LvSuggestions.Visible) = false
       → set(LvSuggestions.Elements) = emptyList
     else
       → set(global filtered) = emptyList
       → for each p in allPatients
            → if contains( downcase(lookup("name", p)), downcase(TxtSearch.Text) )
                  → add p to filtered
       → set(LvSuggestions.Elements) = NamesFrom(filtered)
       → set(LvSuggestions.Visible) = true

[when LvSuggestions.AfterPicking do]
  → DB.StoreValue tag="openPatientId"
       value = lookup("id", select-list-item(filtered, LvSuggestions.SelectionIndex))
  → open another screen "PatientProfile"

[when LvPatients.AfterPicking do]  (same as above but use allPatients & LvPatients)

[when BtnAddPatient.Click]     → open another screen "AddPatient"
[when BtnImportExport.Click]   → open another screen "ImportExport"
[when BtnAbout.Click]          → open another screen "About"
[when Screen1.OtherScreenClosed] → reload allPatients and LvPatients.Elements
```

---

## 3. SCREEN 2 — AddPatient

### 3.1 Component design

| Palette              | Component                 | Rename to         |
|----------------------|---------------------------|-------------------|
| User Interface       | Label × 8                 | Labels for each field (e.g., `LblName`, `LblPhone`, …) |
| User Interface       | TextBox × 7               | `TxtName`, `TxtPhone`, `TxtAddress`, `TxtClinic`, `TxtComplaint`, `TxtTreatment`, `TxtNotes` |
| User Interface       | DatePicker                | `DpStart`         |
| User Interface       | Button                    | `BtnPickPhoto`    |
| User Interface       | Button                    | `BtnTakePhoto`    |
| User Interface       | Image                     | `ImgPreview` (small preview, hidden when no photo) |
| User Interface       | ListView                  | `LvPhotos` (shows file names of attached photos) |
| User Interface       | Button                    | `BtnSave`         |
| Layout               | HorizontalArrangement / VerticalArrangement | As you like for layout; set `Width = Fill parent` |
| Storage              | **File**                  | `File1` (to save photos) |
| Storage              | **TinyDB**                | `DB`              |
| Media                | **Camera**                | `Camera1`         |
| Media                | **ImagePicker**           | `ImagePicker1`    |
| Social               | **Notifier**              | `Notifier1`       |

### 3.2 UI layout

1. Make `Screen2.Scrollable = true` so the long form scrolls.
2. Stack the 7 text boxes vertically with a Label above each (label text matches the field: `Full name *`, `Phone`, `Address`, `Clinic`, `Chief complaint`, `Treatment plan`, `Notes`).
3. Set `TxtAddress`, `TxtComplaint`, `TxtTreatment`, `TxtNotes` → `MultiLine = true`, `Height = 80 pixels`.
4. Set `TxtPhone.NumbersOnly = true`.
5. Place the `DatePicker` (`DpStart`) below the `Clinic` row. Set its `Text` to `Pick start date`.
6. Inside a horizontal arrangement place `BtnPickPhoto` (`Text = Pick from Gallery`) and `BtnTakePhoto` (`Text = Camera`).
7. Below that, place `LvPhotos` (`Height = 100 pixels`) which will display attached photo filenames.
8. At the bottom place `BtnSave` (`Text = Save Patient`, `Width = Fill parent`, dark background, white text).

### 3.3 Logic (Blocks) — numbered steps

Create these global variables (same pattern as before):
- `selectedDate` → text, default `""`.
- `attachedPhotos` → empty list.
- `allPatients` → load from TinyDB on `Screen2.Initialize` (see step 1 below).

1. **When Screen2 opens:** load `allPatients` from `DB.GetValue tag="patients" default=emptyList`.

2. **Start date chosen.** `when DpStart.AfterDateSet` → `set global selectedDate to` a formatted text: `DpStart.Year` + `"-"` + `DpStart.Month` + `"-"` + `DpStart.Day`. Also update a visible Label (e.g., `LblStartDateValue.Text`) so the user sees it.

3. **Pick photos from gallery.** `when BtnPickPhoto.Click` → `call ImagePicker1.Open`.
   - `when ImagePicker1.AfterPicking` → `add items to list` with value `ImagePicker1.Selection` into `global attachedPhotos`. Then `set LvPhotos.Elements to global attachedPhotos`.

4. **Take a photo.** `when BtnTakePhoto.Click` → `call Camera1.TakePicture`.
   - `when Camera1.AfterPicture` → same idea: add `image` to `global attachedPhotos`, update `LvPhotos.Elements`.

5. **Save button.** `when BtnSave.Click`:
   1. If `is empty (TxtName.Text)` → `call Notifier1.ShowAlert("Please enter a name")` and **stop**.
   2. Build a new dictionary (from **Dictionaries** drawer: *make a dictionary*):
      - `id` → `call randomInteger from 1 to 999999999` (quick unique id — or use the Clock component's `Now` milliseconds for a better id).
      - `name` → `TxtName.Text`
      - `phone` → `TxtPhone.Text`
      - `address` → `TxtAddress.Text`
      - `clinic` → `TxtClinic.Text`
      - `complaint` → `TxtComplaint.Text`
      - `treatmentPlan` → `TxtTreatment.Text`
      - `startDate` → `get global selectedDate`
      - `notes` → `TxtNotes.Text`
      - `photos` → `get global attachedPhotos` (list)
      - `reviews` → `create empty list`
      - `createdAt` → `call Clock1.Now` (add a `Clock` component if desired)
   3. `add items to list` — append that dictionary to `global allPatients`.
   4. `call DB.StoreValue tag="patients" valueToStore = global allPatients`.
   5. `call Notifier1.ShowAlert("Patient saved")`.
   6. `close screen` (returns to Home; Screen1's `OtherScreenClosed` will reload the list automatically).

6. **Back with unsaved data? Confirm.** Drag `when Screen2.BackPressed`.
   - If **any** of the text boxes has text OR `attachedPhotos` is not empty:
     - `call Notifier1.ShowChooseDialog` with message `"Discard new patient?"`, button1 `"Discard"`, button2 `"Keep editing"`, cancelable `false`.
     - `when Notifier1.AfterChoosing` → if choice = `"Discard"` → `close screen`.
   - Else → `close screen`.

### 3.4 Block visualisation (textual)

```
[when Screen2.Initialize]
  → set(global allPatients) = DB.GetValue(tag="patients", default=emptyList)

[when DpStart.AfterDateSet]
  → set(global selectedDate) = join( DpStart.Year, "-", DpStart.Month, "-", DpStart.Day )
  → set(LblStartDateValue.Text) = get(global selectedDate)

[when BtnPickPhoto.Click] → call ImagePicker1.Open
[when ImagePicker1.AfterPicking]
  → add item to list: value=ImagePicker1.Selection, list=global attachedPhotos
  → set(LvPhotos.Elements) = get(global attachedPhotos)

[when BtnTakePhoto.Click] → call Camera1.TakePicture
[when Camera1.AfterPicture]
  → add item to list: value=image, list=global attachedPhotos
  → set(LvPhotos.Elements) = get(global attachedPhotos)

[when BtnSave.Click]
  → if isEmpty(TxtName.Text) then call Notifier1.ShowAlert("Please enter a name")  and STOP
  → set(local newP) = make-dict(
       id=randInt(1, 999999999),
       name=TxtName.Text, phone=TxtPhone.Text, address=TxtAddress.Text,
       clinic=TxtClinic.Text, complaint=TxtComplaint.Text,
       treatmentPlan=TxtTreatment.Text, startDate=global selectedDate,
       notes=TxtNotes.Text, photos=global attachedPhotos,
       reviews=emptyList, createdAt=Clock1.Now )
  → add item to list: value=newP, list=global allPatients
  → call DB.StoreValue(tag="patients", value=global allPatients)
  → call Notifier1.ShowAlert("Patient saved")
  → close screen

[when Screen2.BackPressed]
  → if any(textbox has text) OR (attachedPhotos not empty)
       call Notifier1.ShowChooseDialog("Discard new patient?", "Discard", "Keep editing", false)
     else close screen

[when Notifier1.AfterChoosing]
  → if choice = "Discard" then close screen
```

---

## 4. SCREEN 3 — PatientProfile

### 4.1 Components

| Palette | Component | Rename to | Notes |
|---|---|---|---|
| User Interface | Label | `LblPatientName` | Patient name at top |
| User Interface | Label × 7 | `LblPhoneVal`, `LblAddressVal`, `LblClinicVal`, `LblStartDateVal`, `LblComplaintVal`, `LblTreatmentVal`, `LblNotesVal` | Read-only details |
| User Interface | Image | `ImgPhoto` | First photo preview |
| User Interface | ListView | `LvReviews` | Review appointment history |
| User Interface | Label | `LblEditHistTitle` | "Edit History" header |
| User Interface | ListView | `LvEditHistory` | Edit history entries |
| User Interface | TextBox | `TxtWorkDone` | New review: work done |
| User Interface | TextBox | `TxtReviewNotes` | New review: notes |
| User Interface | DatePicker | `DpReviewDate` | New review date |
| User Interface | Button | `BtnAddReviewPhoto` | Attach review photo |
| User Interface | Button | `BtnSaveReview` | Save this review |
| User Interface | Button | `BtnEdit` | Open edit screen |
| User Interface | Button | `BtnExportPdf` | Export profile text (see note) |
| Non-visible | TinyDB | `DB` |   |
| Non-visible | Notifier | `Notifier1` |   |
| Non-visible | Sharing | `Sharing1` | to share text/photo |
| Non-visible | File | `File1` | writes a .txt report |

> **About "PDF":** MIT App Inventor does **not** have a built-in PDF maker. The beginner-friendly replacement is a nicely-formatted **plain-text report (.txt)** that we write to the device's storage and open via the Sharing component. Advanced users can install a third-party PDF extension (e.g., *"PuraVidaApps PDF Extension"*) and call it the same way.

### 4.2 Layout
Top to bottom: `LblPatientName` (large, bold) → small section headers + the value labels → photo preview → `LvReviews` → **"Add Review" section** (date picker, work done, notes, add-photo, save-review) → `LvEditHistory` → `BtnEdit` and `BtnExportPdf` side-by-side at the bottom.

### 4.3 Logic

Create global variables:
- `currentPatient` — dictionary.
- `newReviewPhotos` — empty list.

1. **On screen open, load the patient.**
   - `when Screen3.Initialize`:
     1. `set global allPatients to DB.GetValue tag="patients" default=emptyList`
     2. `set local id to DB.GetValue tag="openPatientId" default=""`
     3. Loop over `allPatients`, if `lookup("id", p)` = `id`, `set global currentPatient to p`.
     4. Populate every `Lbl*.Text` from `currentPatient` using `lookup("field", currentPatient)`.
     5. `set ImgPhoto.Picture` to `select list item (lookup("photos", currentPatient), 1)` if that list isn't empty.
     6. `set LvReviews.Elements` → procedure `ReviewSummaries(lookup("reviews", currentPatient))` that returns strings like `"2025-02-10 · Wire change"` for each review.
     7. `set LvEditHistory.Elements` → `DB.GetValue tag="edits_<id>" default=emptyList`.

2. **Save a review.** `when BtnSaveReview.Click`:
   1. Build `review` dict: `id`, `date`=`DpReviewDate` formatted, `workDone`=`TxtWorkDone.Text`, `notes`=`TxtReviewNotes.Text`, `photos`=`global newReviewPhotos`.
   2. `add item to list` → append to `lookup("reviews", currentPatient)`.
   3. Replace this patient inside `allPatients` (loop to find, then `replace list item` at the matching index with the updated `currentPatient`).
   4. `DB.StoreValue("patients", allPatients)`.
   5. Clear the text boxes, `set global newReviewPhotos = emptyList`, reload `LvReviews`.

3. **Edit button.** `when BtnEdit.Click` → `DB.StoreValue "openPatientId"` (just in case) → `open another screen "EditPatient"`.

4. **Export button (as .txt via Sharing).** `when BtnExportPdf.Click`:
   1. Build a long text `report` by joining labels + values with line breaks. Loop through reviews and append them.
   2. `call File1.SaveFile text=report fileName="/OrthoTracker/" + name + ".txt"`.
   3. `call Sharing1.ShareFile path=file1's path` (Sharing component exposes `ShareFile`).

5. **Confirm-on-exit if an unsaved review is being typed.**
   - `when Screen3.BackPressed`: if `TxtWorkDone.Text` or `TxtReviewNotes.Text` not empty OR `newReviewPhotos` not empty → Notifier `ShowChooseDialog("Unsaved review – discard?", "Discard", "Keep editing")`.

### 4.4 Block visualisation (textual)

```
[when Screen3.Initialize]
  → allPatients = DB.GetValue("patients", emptyList)
  → id = DB.GetValue("openPatientId", "")
  → for each p in allPatients
       if lookup("id", p) = id then set(global currentPatient) = p
  → LblPatientName.Text    = lookup("name", currentPatient)
  → LblPhoneVal.Text       = lookup("phone", currentPatient)
  ... repeat for every field ...
  → if length(lookup("photos", currentPatient)) > 0 then
       ImgPhoto.Picture = select-list-item(lookup("photos", currentPatient), 1)
  → LvReviews.Elements     = ReviewSummaries(lookup("reviews", currentPatient))
  → LvEditHistory.Elements = DB.GetValue("edits_" + id, emptyList)

[when BtnSaveReview.Click]
  → review = make-dict(id=randInt, date=DpReviewDate-formatted,
                       workDone=TxtWorkDone.Text, notes=TxtReviewNotes.Text,
                       photos=global newReviewPhotos)
  → currentReviews = lookup("reviews", currentPatient)
  → add item: review to currentReviews
  → set value in dict: currentPatient["reviews"] = currentReviews
  → for index i in range 1..length(allPatients)
       if lookup("id", select-list-item(allPatients, i)) = lookup("id", currentPatient)
         then replace-list-item(allPatients, i, currentPatient)
  → DB.StoreValue("patients", allPatients)
  → clear(TxtWorkDone, TxtReviewNotes)
  → set(global newReviewPhotos) = emptyList
  → LvReviews.Elements = ReviewSummaries(lookup("reviews", currentPatient))

[when BtnEdit.Click]
  → open another screen "EditPatient"

[when BtnExportPdf.Click]
  → report = join-with-newlines( "Patient: " + name, "Phone: " + phone, ...,
                                  "--- Reviews ---",
                                  for each r in reviews: r.date + " · " + r.workDone + "\n" + r.notes )
  → call File1.SaveFile(text=report, fileName="/OrthoTracker/" + name + ".txt")
  → call Sharing1.ShareFile(file="/OrthoTracker/" + name + ".txt")

[when Screen3.BackPressed]
  → if dirty then Notifier1.ShowChooseDialog("Unsaved review – discard?", "Discard", "Keep editing")
```

---

## 5. SCREEN 4 — EditPatient

### 5.1 Components
Copy the exact layout of **AddPatient**. Add one more ListView `LvEditHistory` at the bottom. Same DB / Notifier / File / ImagePicker / Camera components.

### 5.2 Logic

1. **Pre-fill on open:** `when Screen4.Initialize` → load patient the same way as Screen3, then `set TxtName.Text = lookup("name", currentPatient)` etc. Set `global originalCopy` = a **copy** of the dictionary (use *make a dictionary from pairs* on the same entries) so we can diff later.

2. **Save edits:** `when BtnSave.Click`:
   1. Build `edits` = empty list.
   2. For each field ("name","phone","address","clinic","complaint","treatmentPlan","notes","startDate"), if `originalCopy[field]` ≠ `new value`, add a dictionary `{ field, oldValue, newValue, timestamp=Clock1.Now }` to `edits`.
   3. `existingEdits = DB.GetValue("edits_" + id, emptyList)` → append all of `edits` to `existingEdits` → `DB.StoreValue("edits_" + id, existingEdits)`.
   4. Update `currentPatient` with the new values, replace it inside `allPatients`, `DB.StoreValue("patients", allPatients)`.
   5. `close screen`.

3. **Back with changes?** `when Screen4.BackPressed` → if any field differs from `originalCopy`, `ShowChooseDialog("Discard changes?", "Discard", "Keep editing")`.

### 5.3 Block visualisation (textual)

```
[when Screen4.Initialize]
  → load currentPatient (same as Screen3)
  → set global originalCopy = make-copy-of currentPatient
  → prefill every TextBox from currentPatient

[when BtnSave.Click]
  → edits = emptyList
  → for each field in ["name","phone","address","clinic","complaint","treatmentPlan","notes","startDate"]:
       oldV = lookup(field, originalCopy)
       newV = value from the TextBox
       if oldV ≠ newV then add make-dict(field, oldValue=oldV, newValue=newV, timestamp=Clock1.Now) to edits
  → existing = DB.GetValue("edits_" + id, emptyList)
  → for each e in edits: add e to existing
  → DB.StoreValue("edits_" + id, existing)
  → update currentPatient with new values
  → replace in allPatients & DB.StoreValue("patients", allPatients)
  → close screen

[when Screen4.BackPressed]
  → if any field changed then ShowChooseDialog("Discard changes?", "Discard", "Keep editing")
```

---

## 6. SCREEN 5 — ImportExport

### 6.1 Components
| Palette | Component | Rename |
|---|---|---|
| User Interface | Label | `LblStat` (shows "X patient(s) stored") |
| User Interface | Button | `BtnExport` (`Text = Export JSON Backup`) |
| User Interface | Button | `BtnImport` (`Text = Import Backup`) |
| User Interface | Label | `LblWarn` (`Text = Importing will overwrite current data.`) |
| Storage | File | `File1` |
| Storage | TinyDB | `DB` |
| Social | Sharing | `Sharing1` |
| Social | Notifier | `Notifier1` |

### 6.2 Logic

1. **On open:** `LblStat.Text = "Patients stored: " + length(DB.GetValue("patients", emptyList))`.

2. **Export:** `when BtnExport.Click`:
   1. `text = DB.GetValue("patients", emptyList)` then **convert to text**: use the block `join` with everything — OR paste the list directly into `File1.SaveFile` (App Inventor will serialise it).
   2. `call File1.SaveFile text=text fileName="/OrthoTracker/backup.json"`.
   3. `call Sharing1.ShareFile path=the returned File path`.
   4. `Notifier1.ShowAlert("Backup created.")`.

3. **Import:** `when BtnImport.Click`:
   1. `Notifier1.ShowChooseDialog("Replace current data?", "Import", "Cancel", false)`.
   2. `when Notifier1.AfterChoosing` → if choice = `"Import"` → `call File1.ReadFrom fileName="/OrthoTracker/backup.json"`.
   3. `when File1.GotText` → try to set `DB.StoreValue("patients", text)` after **converting text back to list** (use the *evaluate text as list/dict* block from Dictionaries). On error show Notifier alert.
   4. Update `LblStat.Text` and show success alert.

### 6.3 Block visualisation (textual)

```
[when Screen5.Initialize]
  → LblStat.Text = "Patients stored: " + length(DB.GetValue("patients", emptyList))

[when BtnExport.Click]
  → patients = DB.GetValue("patients", emptyList)
  → File1.SaveFile(text=toString(patients), fileName="/OrthoTracker/backup.json")
  → Sharing1.ShareFile(file="/OrthoTracker/backup.json")
  → Notifier1.ShowAlert("Backup created.")

[when BtnImport.Click]
  → Notifier1.ShowChooseDialog("Replace current data?", "Import", "Cancel", false)

[when Notifier1.AfterChoosing]
  → if choice="Import" then File1.ReadFrom(fileName="/OrthoTracker/backup.json")

[when File1.GotText]
  → list = textToList(text)   ← from the Lists/Dictionaries drawer
  → DB.StoreValue("patients", list)
  → LblStat.Text = "Patients stored: " + length(list)
  → Notifier1.ShowAlert("Import successful.")
```

---

## 7. SCREEN 6 — About

### 7.1 Components

| Palette | Component | Rename |
|---|---|---|
| User Interface | Label | `LblAboutTitle` (`Orthodontic Patient Tracker`, bold, 22pt) |
| User Interface | Label | `LblAboutCredits` (multi-line, see text below) |
| User Interface | Label | `LblAboutVersion` (`Version 1.0.0`) |

### 7.2 Layout
One scrollable column, generous padding.

### 7.3 Text content (exact plain text)
Paste this into `LblAboutCredits.Text`:

```
Built with Emergent.

Clinical concept & product direction: Dr. Sukrit.

A fully offline, privacy-first tracker designed for orthodontists who want a fast, frictionless way to record patient information, photograph progress, and generate shareable visit reports from the operatory.

All data is stored locally on this device. No internet connection is required. Export or import backups anytime from the Home screen.
```

### 7.4 Logic
None — this is purely a static screen.

---

## 8. Test on your phone

1. Top menu → **Connect → AI Companion**. A QR code + 6-character code appears.
2. Open **MIT AI2 Companion** on your phone → tap **scan QR code**.
3. The app will load live on your phone. Any Block change is reflected instantly.
4. Add a patient, add a review, restart the app — everything persists.

## 9. Build the APK (offline-installable)

1. Top menu → **Build → Android App (.apk)**.
2. Wait 1–2 minutes. Scan the resulting QR code with your phone to download and install the APK.
3. On Android you may need to allow "Install from unknown sources" in Settings.

---

## 10. Block screenshots / references

MIT does not allow us to embed live PNGs from this guide, but you can copy any of the blocks visually by searching inside their drawer names:

- **Events (yellow):** component drawer → scroll to bottom for `when .*`.
- **Methods (purple):** component drawer → `call .*`.
- **Properties (green):** component drawer → `set .* to` / `get .*`.
- **Dictionaries drawer** (Built-in) → `make a dictionary from pairs`, `lookup value for key in dictionary`, `set value for key in dictionary`.
- **Lists drawer** (Built-in) → `create empty list`, `add items to list`, `length of list`, `select list item`, `replace list item`, `for each item in list`, `is list empty`.
- **Text drawer** → `join`, `contains`, `downcase`, `length`, `split at spaces`.

A community-maintained gallery of block snapshots covering exactly these patterns lives at the MIT App Inventor docs: https://appinventor.mit.edu/explore/ai2/tutorials (section *"Make it talk"* → *"Lists and TinyDB"*).

---

## 11. Cheat sheet — where does data live?

| Thing                   | TinyDB tag              | Type                |
|-------------------------|-------------------------|---------------------|
| All patients            | `patients`              | list of dictionaries |
| Which patient to open   | `openPatientId`         | number              |
| Edit history (per pid)  | `edits_<patientId>`     | list of dictionaries |
| Photo files             | stored on disk via `File`, referenced by path inside each patient's `photos` list |

That's it. Work through the screens sequentially, and save your project often (Projects → Save). If a block turns red it means a socket type mismatch — hover the block to see the error hint.

Good luck — you just built a real, offline-capable clinical app. 🦷
