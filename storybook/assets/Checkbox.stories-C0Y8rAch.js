import{j as e,p as m}from"./iframe-CkqJZGvY.js";import{T as l}from"./TestRouter--Cu3LOAJ.js";import{C as r}from"./Checkbox-Dgdwcex4.js";import{F as p}from"./Flex-9zQGxgxv.js";import{L as u}from"./Link-WD6akREM.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Du8qmEem.js";import"./BUIProvider-CtbIsTM_.js";import"./Checkbox-Fby4FTfj.js";import"./utils-DsH8sGvN.js";import"./useObjectRef-CMKNLBoL.js";import"./FieldError-BeeGi-xm.js";import"./Text-CAgj7O54.js";import"./Hidden-QgXhmrcT.js";import"./useFocusRing-COlkqzqE.js";import"./Form-DIPDVxv4.js";import"./useFormValidation-CZI4Zeaj.js";import"./Label-CbgCh6zL.js";import"./useField-BkDcI3Kh.js";import"./useLabel-D72IU8Oa.js";import"./useLabels-UsdVi2gA.js";import"./useToggle-CnDQQ6B_.js";import"./useFormReset-D-JohH6R.js";import"./usePress-XtvZkc-t.js";import"./textSelection-DngYF2qq.js";import"./getMetaValue-D9X3JnCC.js";import"./useSlot-B73c5X44.js";import"./useToggleState-BqZo9KaC.js";import"./useControlledState-D_trVoOQ.js";import"./useHover-DOe1KWLZ.js";import"./VisuallyHidden-gzXiAByH.js";import"./index-FsecefJZ.js";import"./useLink-BIRDoEh0.js";import"./getNodeText-LHDFKQOx.js";import"./BUIRoutingProvider-C7PJHiGT.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
