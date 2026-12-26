import{j as e,p as m}from"./iframe-CD2zXzcs.js";import{T as l}from"./TestRouter-BLLec5EG.js";import{C as r}from"./Checkbox-UwVdgIOX.js";import{F as p}from"./Flex-DLiP0fu5.js";import{L as u}from"./Link-DKyjRkiD.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Beao2-J4.js";import"./BUIProvider-BNGSG2qf.js";import"./Checkbox-Bn9iuukC.js";import"./utils-Cj-oO68f.js";import"./useObjectRef-DJRh9JGT.js";import"./FieldError-DZpOcghp.js";import"./Text-BRGDf89B.js";import"./Hidden-CrgFtWjX.js";import"./filterDOMProps-Umtix6XL.js";import"./openLink-BXXgcBlN.js";import"./Form-B7GEKlDv.js";import"./useFormValidation-UnarOL8N.js";import"./useFocusRing-W3-tBIz4.js";import"./Label-ChYh3kUK.js";import"./useField-CoyaFY-a.js";import"./useLabel-WQDOiWnm.js";import"./useLabels-BNWSunDM.js";import"./useToggle-CgO-BC_b.js";import"./useFormReset-CmlNva1e.js";import"./usePress-DaROBpOK.js";import"./textSelection-DYEgcXW1.js";import"./getMetaValue-mx_gdn-H.js";import"./useSlot-DttxFW8w.js";import"./useToggleState-DcHEIp3C.js";import"./useControlledState-CRXFSynv.js";import"./useHover-B3zKue9k.js";import"./VisuallyHidden-vJlZYNUz.js";import"./index-BspdXi3g.js";import"./useLink-BvHtmNpA.js";import"./getNodeText-UpI46fZS.js";import"./BUIRoutingProvider-BKV06I-g.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
