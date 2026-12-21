import {
  DEFAULT_CANVAS_H,
  DEFAULT_CANVAS_W,
  DEFAULT_SCRIPT_OPTIONS,
  type JsonUiProject,
} from './jsonUiTypes';

export function createBlankJsonUiProject(): JsonUiProject {
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: 'Untitled UI',
    namespace: 'my_custom_ui',
    screenName: 'main_screen',
    canvasWidth: DEFAULT_CANVAS_W,
    canvasHeight: DEFAULT_CANVAS_H,
    serverFormHook: true,
    updatedAt: Date.now(),
    elements: [],
    scriptForm: {
      formType: 'action',
      triggerType: 'customCommand',
      triggerValue: 'gridbench:menu',
      functionName: 'openCustomUi',
      variableName: 'customForm',
      title: 'Custom Menu',
      titleTag: '§r§g§b',
      body: '',
      submitButtonText: 'Submit',
      button1Text: 'Confirm',
      button1Action: 'message',
      button1Payload: '§aConfirmed!',
      button1Code: '',
      button2Text: 'Cancel',
      button2Action: 'message',
      button2Payload: '§cCancelled.',
      button2Code: '',
      cancelCode: '',
      options: { ...DEFAULT_SCRIPT_OPTIONS },
      controls: [],
    },
  };
}
