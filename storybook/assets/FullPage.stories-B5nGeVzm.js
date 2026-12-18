import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-JKEAQgqv.js";import{T as y}from"./TestRouter-BhdGY1yu.js";import{P as l}from"./PluginHeader-B7VNJ0HZ.js";import{C as p}from"./Container-Cve4YZB5.js";import{T as t}from"./Text-Dmog7C75.js";import{B as j}from"./BUIProvider-Bx2LSctB.js";import"./preload-helper-PPVm8Dsz.js";import"./index-H8_hJWT6.js";import"./index-CW48VUp-.js";import"./utils-CFEXL_oF.js";import"./useObjectRef-CVQgzBmI.js";import"./useCollection-PbPNiA_G.js";import"./CollectionBuilder-BIIj-two.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./Hidden-hZYiuswn.js";import"./keyboard-BIKt3saE.js";import"./getMetaValue-CCmEcMF9.js";import"./FocusScope-pfJ5E8qS.js";import"./useEvent-yu4fs7K6.js";import"./useFocusRing-DwEcJWft.js";import"./I18nProvider-2GEg0x1u.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./useControlledState-Cl2jDhHE.js";import"./Link-B_3i0xE0.js";import"./useLink-D8Uu7L6Y.js";import"./useHover-Yg3evMYN.js";import"./useLocalizedStringFormatter-BbX7vCf8.js";import"./Button-C_eHCUOn.js";import"./Label-CLLdin76.js";import"./useLabel-BseNi7VN.js";import"./useLabels-ATCUyhQ7.js";import"./number-Dz5LQf61.js";import"./useButton-cYd91GN7.js";import"./Menu-BW96Uylw.js";import"./Autocomplete-Cys9DygV.js";import"./useLoadMoreSentinel-CRgzbA2W.js";import"./Input-CgifBNMi.js";import"./ListBox-DtmpcGRR.js";import"./SelectionIndicator-MdTW0FWx.js";import"./Separator-BRHS_vu1.js";import"./Text-BGViSGi6.js";import"./useListState-BPwMLB7c.js";import"./Dialog-BJfDaUlJ.js";import"./Heading-BjssqSaD.js";import"./useOverlayTriggerState-BUhnrOWO.js";import"./VisuallyHidden-BcA7TJRU.js";import"./animation-C1xTAfzJ.js";import"./SearchField-DcZXyVIY.js";import"./FieldError-D4GRAI4b.js";import"./Form-Do7ti_K4.js";import"./useFormValidation-BZhTf37Q.js";import"./useTextField-D9NV1u7S.js";import"./useField-DM8VdVS4.js";import"./useFormReset-CKGR-EuH.js";import"./Virtualizer-B7cKOkQn.js";import"./useFilter-Bg904LJB.js";import"./getNodeText-ioKoIIdM.js";import"./BUIRoutingProvider-CCOoMphu.js";import"./Link-C9QaMwxK.js";import"./Tooltip-CISMnK3w.js";import"./useTooltipTriggerState-1dqeMHJy.js";import"./VisuallyHidden-D2cjRncw.js";import"./Tabs-Dpx5SPbS.js";import"./useHasTabbableChild-Bp6Lckck.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
