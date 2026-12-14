import{j as e,p as m}from"./iframe-C4SoTSOG.js";import{T as l}from"./TestRouter-BNfUyyMK.js";import{C as r}from"./Checkbox-DRREb8YA.js";import{F as p}from"./Flex-CiErudeZ.js";import{L as u}from"./Link-CoGvwO1u.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DJHllSuw.js";import"./BUIProvider-aqW_oSCz.js";import"./Checkbox-NQPhS2aS.js";import"./utils-BlJL7LJd.js";import"./useObjectRef-B_ABXSrM.js";import"./FieldError-CAExgeM9.js";import"./Text-BsLTH3KJ.js";import"./Hidden-CHpNLTyZ.js";import"./useFocusRing-DAI3fRj5.js";import"./Form-DHQ3qoMY.js";import"./useFormValidation-CSLNbQk-.js";import"./Label-CE8CXatf.js";import"./useField-BG6RfOy9.js";import"./useLabel-_Hyy4RBr.js";import"./useLabels-Dfa6q-dz.js";import"./useToggle-B_scnJfY.js";import"./useFormReset-Cb2GwmrN.js";import"./usePress-Bdnoh6bu.js";import"./textSelection-ClO6EZbP.js";import"./getMetaValue-DCF01JJa.js";import"./useSlot-B1GZMtHl.js";import"./useToggleState-C60elvgc.js";import"./useControlledState-oGOLnJed.js";import"./useHover-CrFJdZUW.js";import"./VisuallyHidden-BWyOtuaU.js";import"./index-CSJ6xwMw.js";import"./useLink-DxK9yRrw.js";import"./getNodeText-ByyYs4cf.js";import"./BUIRoutingProvider-Du0r29RU.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
