import{j as e,p as m}from"./iframe-CTv_ThWl.js";import{T as l}from"./TestRouter-BblyusPE.js";import{C as r}from"./Checkbox-jyPOX3b9.js";import{F as p}from"./Flex-CaJywsuW.js";import{L as u}from"./Link-BrgG6jVu.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DeQzmwkl.js";import"./BUIProvider-DhPMx5Vu.js";import"./Checkbox-BW_Zx9us.js";import"./utils-DFtPqwza.js";import"./useObjectRef-BqhUOl2T.js";import"./FieldError-B_rm_wNt.js";import"./Text-CkTk1pxt.js";import"./Hidden-BbcvXWe8.js";import"./useFocusRing-x6gNxpEG.js";import"./Form-PhZJMBPW.js";import"./useFormValidation-CBh_IGxZ.js";import"./Label-S_keZ4tA.js";import"./useField-D2arO3pR.js";import"./useLabel-CB8v1dV4.js";import"./useLabels-BF7nFqCN.js";import"./useToggle-BvCjHwop.js";import"./useFormReset-Hp1rPbJD.js";import"./usePress-KH4SPP2C.js";import"./textSelection-C-XN40PG.js";import"./getMetaValue-BQS3TXIf.js";import"./useSlot-C9E7yvDB.js";import"./useToggleState-BjeJJTN2.js";import"./useControlledState-CkN4iPZj.js";import"./useHover-CIyqVL-0.js";import"./VisuallyHidden-DgU1nmVc.js";import"./index-B4BWNHky.js";import"./useLink-DCQ6Nw49.js";import"./getNodeText-CC7MmdSM.js";import"./BUIRoutingProvider-CVYfFteN.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
