import{j as e,p as m}from"./iframe-DxMl12f0.js";import{T as l}from"./TestRouter-BPry15am.js";import{C as r}from"./Checkbox-CUB7F81B.js";import{F as p}from"./Flex-CKdmOZPk.js";import{L as u}from"./Link-Ckpuh0OP.js";import"./preload-helper-PPVm8Dsz.js";import"./index-nzz-P8v-.js";import"./BUIProvider-CODZF7Gz.js";import"./Checkbox-OTT6Y_kb.js";import"./utils-3NL5k6MD.js";import"./useObjectRef-DkL9ubw7.js";import"./FieldError-DOD1FWzb.js";import"./Text-Die52xPO.js";import"./Hidden-CNVj1O9n.js";import"./useFocusRing-BUeBOB9T.js";import"./Form-pdnkPNCy.js";import"./useFormValidation-BWh7_wQn.js";import"./Label-DO3oNf8-.js";import"./useField-Dsdiaa5J.js";import"./useLabel-BboIV_hU.js";import"./useLabels-zLztKJui.js";import"./useToggle-DxpYHuA0.js";import"./useFormReset-DfraqcsO.js";import"./usePress-DgtfUK3u.js";import"./textSelection-BT0jY6mz.js";import"./getMetaValue-0DfvLMPS.js";import"./useSlot-C4V3wBRe.js";import"./useToggleState-DdhY2BUA.js";import"./useControlledState-CB_Dp0WN.js";import"./useHover-9R4RWvxN.js";import"./VisuallyHidden-CkIztYT8.js";import"./index-B_F3XhPU.js";import"./useLink-amxKkkhK.js";import"./getNodeText-DZv6kL1R.js";import"./BUIRoutingProvider-ClKwZ-8A.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
})`,...a.input.parameters?.docs?.source}}};const N=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,N as __namedExportsOrder};
