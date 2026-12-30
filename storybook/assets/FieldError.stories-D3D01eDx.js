import{j as r,p as d}from"./iframe-C9QcaO5d.js";import{$ as m}from"./Form-CHX1tRd9.js";import{$ as a}from"./Input-C7HSCLWb.js";import{$ as s}from"./TextField-CgZKMjyn.js";import{F as o}from"./FieldError-D0Q-Ch4d.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-J1hCKG7X.js";import"./useObjectRef-GvX-OEme.js";import"./useFormValidation-quUlGsbm.js";import"./filterDOMProps-Dbv_j07o.js";import"./openLink-zq1wqsa6.js";import"./useFocusRing-cbLXyo-J.js";import"./useHover-Dg0OfThU.js";import"./Hidden-Df02jfjO.js";import"./FieldError-CTBcPGdx.js";import"./Text-C6gSpqkf.js";import"./Autocomplete-D-3jkDfm.js";import"./keyboard-DBtMuoG1.js";import"./getMetaValue-wVLxFFO5.js";import"./useEvent-BXbyuqkQ.js";import"./useLabels-CqidSK5T.js";import"./useLocalizedStringFormatter-CuiHI18V.js";import"./I18nProvider-DOsbEO_j.js";import"./useControlledState-CTfKET7W.js";import"./Label-DwXWbOYq.js";import"./useTextField-nA9REry9.js";import"./useField-Ctho9lXy.js";import"./useLabel-BL9iOcGJ.js";import"./useFormReset-BYAfe3BS.js";const l=d.meta({title:"Backstage UI/FieldError",component:o}),e=l.story({render:()=>r.jsx(m,{validationErrors:{demo:"This is a server validation error."},children:r.jsxs(s,{name:"demo",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{})]})})}),i=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:"This is a custom error message."})]})}),t=l.story({render:()=>r.jsxs(s,{isInvalid:!0,validationBehavior:"aria",validate:()=>"This field is invalid",style:{display:"flex",flexDirection:"column",alignItems:"flex-start"},children:[r.jsx(a,{}),r.jsx(o,{children:({validationErrors:n})=>n.length>0?n[0]:"Field is invalid"})]})});e.input.parameters={...e.input.parameters,docs:{...e.input.parameters?.docs,source:{originalSource:`meta.story({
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
