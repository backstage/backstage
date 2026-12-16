import{j as e,p as m}from"./iframe-CF0-AcsJ.js";import{T as l}from"./TestRouter-dIoaafMc.js";import{C as r}from"./Checkbox-BlrU4iZA.js";import{F as p}from"./Flex-SVP-Q0KH.js";import{L as u}from"./Link-j-ZHxsiX.js";import"./preload-helper-PPVm8Dsz.js";import"./index-4ruC6-1e.js";import"./BUIProvider-BKD0U2_R.js";import"./Checkbox-C4YohXl5.js";import"./utils-D4RJMG6x.js";import"./useObjectRef-ZjImbC00.js";import"./FieldError-PcCBnzsJ.js";import"./Text-DlwyDWL7.js";import"./Hidden-BlahNl2H.js";import"./filterDOMProps-DsT7Nngk.js";import"./openLink-B85UO-Ar.js";import"./Form-qBEmwpIx.js";import"./useFormValidation-TmYy-rBX.js";import"./useFocusRing-dmcimH-L.js";import"./Label-CHQuIh-q.js";import"./useField-Bq0jLlmx.js";import"./useLabel-C-VH0Da_.js";import"./useLabels-j2Tt06_b.js";import"./useToggle-BobCaIjn.js";import"./useFormReset-Bx1tEZL5.js";import"./usePress-B3oob9GW.js";import"./textSelection-BeOZBMs9.js";import"./getMetaValue-DDMPH0pv.js";import"./useSlot-CcuCCUZT.js";import"./useToggleState-jsdCE1Eo.js";import"./useControlledState-CnBkzvGD.js";import"./useHover-CXjPEJhp.js";import"./VisuallyHidden-Ccj3oVJs.js";import"./index-D9lW9pMt.js";import"./useLink-C1UxbzqE.js";import"./getNodeText-C2lGr6ir.js";import"./BUIRoutingProvider-BYFxjjJA.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Accept terms and conditions'
  }
})`,...t.input.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isSelected: true
  }
})`,...i.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Select all',
    isIndeterminate: true
  }
})`,...n.input.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    children: <>
        I agree to receive future communication from Spotify. You may
        unsubscribe from these communications at any time. Please review our{' '}
        <Link href="#">Privacy Policy</Link>
      </>
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>]
})`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isInvalid: true
  }
})`,...o.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  ...Default.input,
  render: () => <Flex direction="column" gap="2">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
      <Checkbox isDisabled>Disabled</Checkbox>
      <Checkbox isSelected isDisabled>
        Checked & Disabled
      </Checkbox>
      <Checkbox isIndeterminate isDisabled>
        Indeterminate & Disabled
      </Checkbox>
      <Checkbox isInvalid>Invalid</Checkbox>
      <Checkbox isInvalid isSelected>
        Invalid & Checked
      </Checkbox>
      <Checkbox isInvalid isIndeterminate>
        Invalid & Indeterminate
      </Checkbox>
    </Flex>
})`,...a.input.parameters?.docs?.source}}};const X=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,X as __namedExportsOrder};
