import{j as r,p as d}from"./iframe-BtvOo3VJ.js";import{$ as m}from"./Form-BoKIvfLm.js";import{$ as a}from"./Input-DV2h9leg.js";import{$ as s}from"./TextField-D5R9uyyj.js";import{F as o}from"./FieldError-D2jo-AOc.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-EfuOING2.js";import"./useObjectRef-DoQiTI_Y.js";import"./useFormValidation-CTysNA6d.js";import"./filterDOMProps-QA-AE9bE.js";import"./openLink-B4sF6Lbl.js";import"./useFocusRing-UNBL1K6_.js";import"./useHover-BoxDAK9q.js";import"./Hidden-eHX5Bj47.js";import"./FieldError-TVNijSW9.js";import"./Text-CE0xQix5.js";import"./Autocomplete-SMR5cJxp.js";import"./keyboard-aR30dB6k.js";import"./getMetaValue-Ciie50y4.js";import"./useEvent-DwJGdyXE.js";import"./useLabels-2pl0wiky.js";import"./useLocalizedStringFormatter-BJg8iJOT.js";import"./I18nProvider-2tNwmpId.js";import"./useControlledState-Bussyi8Z.js";import"./Label-DPNFIRgD.js";import"./useTextField-ByQc-R8C.js";import"./useField-2Jc2rL9i.js";import"./useLabel-CxKLn0mw.js";import"./useFormReset-D5CUqTl6.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
