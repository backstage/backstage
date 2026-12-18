import{j as e,p as m}from"./iframe-JKEAQgqv.js";import{T as l}from"./TestRouter-BhdGY1yu.js";import{C as r}from"./Checkbox-DeUXdIjc.js";import{F as p}from"./Flex-CknIJc9Z.js";import{L as u}from"./Link-C9QaMwxK.js";import"./preload-helper-PPVm8Dsz.js";import"./index-H8_hJWT6.js";import"./BUIProvider-Bx2LSctB.js";import"./Checkbox-CwoB_Uwj.js";import"./utils-CFEXL_oF.js";import"./useObjectRef-CVQgzBmI.js";import"./FieldError-D4GRAI4b.js";import"./Text-BGViSGi6.js";import"./Hidden-hZYiuswn.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./Form-Do7ti_K4.js";import"./useFormValidation-BZhTf37Q.js";import"./useFocusRing-DwEcJWft.js";import"./Label-CLLdin76.js";import"./useField-DM8VdVS4.js";import"./useLabel-BseNi7VN.js";import"./useLabels-ATCUyhQ7.js";import"./useToggle-rCEDl6ri.js";import"./useFormReset-CKGR-EuH.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./getMetaValue-CCmEcMF9.js";import"./useSlot-Bo6t_aDZ.js";import"./useToggleState-AP-uhrIR.js";import"./useControlledState-Cl2jDhHE.js";import"./useHover-Yg3evMYN.js";import"./VisuallyHidden-BcA7TJRU.js";import"./index-CW48VUp-.js";import"./useLink-D8Uu7L6Y.js";import"./getNodeText-ioKoIIdM.js";import"./BUIRoutingProvider-CCOoMphu.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
