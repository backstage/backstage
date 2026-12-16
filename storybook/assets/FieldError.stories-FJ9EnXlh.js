import{j as r,p as d}from"./iframe-b-099oUY.js";import{$ as m}from"./Form-CzYXbleE.js";import{$ as a}from"./Input-BsHXdWp1.js";import{$ as s}from"./TextField-RjI-Gc69.js";import{F as o}from"./FieldError-DQuPpBeL.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BcZOjE46.js";import"./useObjectRef-_cdZxeHN.js";import"./useFormValidation--mOXP5q2.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./useFocusRing-DbrzlkJ5.js";import"./useHover-BrchwSoU.js";import"./Hidden-MtBgmG93.js";import"./FieldError-DVNJipvU.js";import"./Text-QDC9sxQ6.js";import"./Autocomplete-DOLrtMhi.js";import"./keyboard-BL1sCqHe.js";import"./getMetaValue-5TgIQIFF.js";import"./useEvent-TAPLmRPe.js";import"./useLabels-8WjaigwA.js";import"./useLocalizedStringFormatter-DoyLLNX9.js";import"./I18nProvider-WUSs6ely.js";import"./useControlledState-DvSs12Vx.js";import"./Label-BpceP1C4.js";import"./useTextField-CzfEc_JX.js";import"./useField-2f06Xi0H.js";import"./useLabel-CzpsDhnF.js";import"./useFormReset-B2Q247AH.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Form validationErrors={{
    demo: 'This is a server validation error.'
  }}>
      <TextField name="demo" style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start'
    }}>
        <Input />
        <FieldError />
      </TextField>
    </Form>
})`,...e.input.parameters?.docs?.source}}};i.input.parameters={...i.input.parameters,docs:{...i.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <TextField isInvalid validationBehavior="aria" style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  }}>
      <Input />
      <FieldError>This is a custom error message.</FieldError>
    </TextField>
})`,...i.input.parameters?.docs?.source}}};t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <TextField isInvalid validationBehavior="aria" validate={() => 'This field is invalid'} style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  }}>
      <Input />
      <FieldError>
        {({
        validationErrors
      }) => validationErrors.length > 0 ? validationErrors[0] : 'Field is invalid'}
      </FieldError>
    </TextField>
})`,...t.input.parameters?.docs?.source}}};const U=["WithServerValidation","WithCustomMessage","WithRenderProp"];export{i as WithCustomMessage,t as WithRenderProp,e as WithServerValidation,U as __namedExportsOrder};
