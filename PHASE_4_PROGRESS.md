# Phase 4 Progress - App.tsx Refactoring

**Status:** In Progress
**Date:** 2025-11-25

---

## ✅ Completed

### 1. Module System Integration
- ✅ Added import for `initializeModes` and `modeRegistry`
- ✅ Added `useEffect` to initialize all modes on app startup
- ✅ Modes are now registered and available via registry

```typescript
import { initializeModes, modeRegistry } from './modules';

useEffect(() => {
  initializeModes();
  console.log('✅ Modes initialized:', modeRegistry.getAllIds());
}, []);
```

### 2. State Refactoring
- ✅ Changed `selectedMode` from union type to `string | null`
- ✅ Added `modeOptions` state to store mode-specific options

**Before:**
```typescript
const [selectedMode, setSelectedMode] = useState<'general' | 'shoe' | 'clothing' | ...>(null);
const [allegroOutputCount, setAllegroOutputCount] = useState<number>(1);
```

**After:**
```typescript
const [selectedMode, setSelectedMode] = useState<string | null>(null);
const [modeOptions, setModeOptions] = useState<Record<string, any>>({});
// allegroOutputCount now stored in modeOptions['allegro']
```

### 3. Cost Estimation Function
- ✅ Refactored `estimateProcessingCost` to use registry

**Before:** Hard-coded costs
```typescript
const baseCost = {
  general: 0.04,
  shoe: 0.06,
  ...
};
const totalCost = baseCost[mode] * fileCount;
```

**After:** Dynamic from registry
```typescript
const modeInstance = modeRegistry.get(mode);
if (modeInstance) {
  const options = modeOptions[mode] || {};
  const cost = modeInstance.estimateCost(fileCount, options);
  return cost.toFixed(2);
}
```

---

## 🔄 Next Steps (Phase 4 Continued)

### 1. Replace Mode Selection UI
**Current:** Hard-coded buttons for each mode (lines ~2450-2575)
```typescript
<button onClick={() => setSelectedMode('shoe')}>...</button>
<button onClick={() => setSelectedMode('general')}>...</button>
// etc...
```

**Target:** Dynamic rendering from registry
```typescript
{modeRegistry.getAll().map(mode => (
  <button
    key={mode.config.id}
    onClick={() => setSelectedMode(mode.config.id)}
    className={selectedMode === mode.config.id ? 'active' : ''}
  >
    {mode.config.icon}
    {mode.config.name}
  </button>
))}
```

### 2. Replace Mode-Specific UI Sections
**Current:** Conditional rendering based on selectedMode
```typescript
{selectedMode === 'allegro' && (
  <div>ALLgro specific options...</div>
)}
```

**Target:** Use mode.renderUI()
```typescript
{selectedMode && modeRegistry.get(selectedMode)?.renderUI({
  uploadedFiles,
  onFilesUploaded: setUploadedFiles,
  onStartProcessing: handleStartProcessing,
  isLoading: isProcessing,
  setModeOptions: (opts) => setModeOptions(prev => ({...prev, [selectedMode]: opts})),
  getModeOptions: () => modeOptions[selectedMode] || {}
})}
```

### 3. Replace Processing Logic
**Current:** Large switch/if-else for each mode (lines ~650-800)
```typescript
const handleStartProcessing = async () => {
  if (selectedMode === 'general') {
    // general processing logic
  } else if (selectedMode === 'shoe') {
    // shoe processing logic
  }
  // etc...
};
```

**Target:** Delegate to mode.processFiles()
```typescript
const handleStartProcessing = async () => {
  if (!selectedMode) return;

  const mode = modeRegistry.get(selectedMode);
  if (!mode) {
    // Handle legacy modes (banner)
    // ... existing logic
    return;
  }

  setIsProcessing(true);
  try {
    const results = await mode.processFiles(
      uploadedFiles,
      (step, current, total, detail) => {
        setProcessingProgress({ current, total, filename: detail || '' });
      },
      modeOptions[selectedMode]
    );
    setProcessedResults(results);
  } catch (error) {
    handleApiError(error);
  } finally {
    setIsProcessing(false);
  }
};
```

### 4. Clean Up Redundant State
**States to potentially remove:**
- `allegroOutputCount` → move to `modeOptions['allegro'].outputCount`
- Mode-specific states scattered throughout
- Consolidate into `modeOptions` object

---

## 📊 Current Status

| Component | Before | After | Status |
|-----------|--------|-------|--------|
| **Imports** | Direct service imports | + Registry imports | ✅ Done |
| **State** | Union type selectedMode | string selectedMode | ✅ Done |
| **Mode Options** | Separate states | Unified modeOptions | ✅ Done |
| **Initialization** | N/A | initializeModes() | ✅ Done |
| **Cost Estimation** | Hard-coded | Registry-based | ✅ Done |
| **Mode Selection UI** | Hard-coded buttons | Dynamic buttons | ⏳ Todo |
| **Mode UI Rendering** | Conditional blocks | mode.renderUI() | ⏳ Todo |
| **Processing Logic** | Switch/if-else | mode.processFiles() | ⏳ Todo |
| **State Cleanup** | Scattered | Consolidated | ⏳ Todo |

---

## 🎯 Benefits So Far

1. **Cost Calculation:** Now centralized in mode modules, easier to update
2. **Type Safety:** String-based mode selection allows dynamic mode loading
3. **Extensibility:** New modes can be added without modifying App.tsx
4. **Preparation:** Foundation laid for full modular rendering

---

## ⚠️ Important Notes

### Banner Mode
- Banner mode is NOT yet modularized
- Keep existing banner logic in App.tsx
- Add banner module in future iteration

### Backward Compatibility
- Legacy mode handling in `estimateProcessingCost` fallback
- Ensures smooth migration
- Can be removed once all modes are modularized

### Build Status
- ✅ All builds passing
- Bundle size: 350.65 kB (slight increase from 334 kB due to module imports)
- No TypeScript errors

---

## 🚀 Estimated Remaining Work

| Task | Complexity | Time Est. |
|------|-----------|-----------|
| Replace mode selection UI | Medium | 30 min |
| Implement dynamic rendering | Medium | 30 min |
| Replace processing logic | High | 1 hour |
| Clean up state | Low | 20 min |
| Testing | High | 1 hour |
| **Total** | | **~3.5 hours** |

---

## 📝 Testing Checklist (for completion)

- [ ] All 7 modular modes work correctly
- [ ] Banner mode still works (legacy)
- [ ] Cost estimation accurate for all modes
- [ ] Options (like allegro output count) persist correctly
- [ ] File upload works for all modes
- [ ] Processing completes successfully
- [ ] Results display correctly
- [ ] No TypeScript errors
- [ ] No console errors
- [ ] Build size acceptable

---

## 🎓 Key Learnings

1. **Gradual Migration:** Refactoring incrementally reduces risk
2. **Registry Pattern:** Powerful for plugin-style architectures
3. **State Management:** Unified options object > scattered states
4. **Type Flexibility:** String-based IDs enable dynamic behavior

---

**Last Updated:** 2025-11-25 16:30
**Next Session:** Continue with mode UI replacement
