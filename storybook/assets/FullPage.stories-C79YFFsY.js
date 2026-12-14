import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DrKxG0dR.js";import{T as y}from"./TestRouter-C9tHg2U-.js";import{P as l}from"./PluginHeader-COj4NgfT.js";import{C as p}from"./Container-CkDSIXXB.js";import{T as t}from"./Text-B9jb5e0d.js";import{B as j}from"./BUIProvider-DO3kE9CM.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DDI0tmA0.js";import"./index-BCk-FOZk.js";import"./utils-BUwAp83u.js";import"./useObjectRef-BNJU1xb9.js";import"./useCollection-uJYZIww1.js";import"./useFocusRing-C3NXMVZ4.js";import"./Hidden-B4gYX-5R.js";import"./keyboard-B1A4pBUD.js";import"./getMetaValue-DdY_cRuP.js";import"./FocusScope-DdcmrdL-.js";import"./useEvent-CwRPqqhp.js";import"./I18nProvider-CdJl1RNs.js";import"./usePress-G_f-yGs3.js";import"./textSelection-YDVKlEcY.js";import"./useControlledState-Dgwihqcq.js";import"./Link-DFUAzc0N.js";import"./useLink-BPVQ-hVv.js";import"./useHover-CX-PYKQV.js";import"./useLocalizedStringFormatter-Bji2yebE.js";import"./Button-B0vw6L6Y.js";import"./Label-BxqZ_ZKL.js";import"./useLabel-CBMsOdfj.js";import"./useLabels-Ct9DPrzm.js";import"./number-C8SvZ_4j.js";import"./useButton-BxyQuR6G.js";import"./Menu-DNyqPJhQ.js";import"./Autocomplete-CZwaVvUv.js";import"./useLoadMoreSentinel-CHPUvq7z.js";import"./Input-DY74WYnK.js";import"./ListBox-Brm34euU.js";import"./SelectionIndicator-Ctq08056.js";import"./Text-C8pbo58h.js";import"./useListState-DXPsE8Wf.js";import"./Dialog-DGKsvmX4.js";import"./Heading-CKG61fu6.js";import"./useOverlayTriggerState-B1eRoG9l.js";import"./VisuallyHidden-3Slqelt0.js";import"./animation-BztxHqu0.js";import"./SearchField-nLtlIyER.js";import"./FieldError-YV87UuLz.js";import"./Form-COB716C3.js";import"./useFormValidation-B1BBUDNT.js";import"./useTextField-DaPgqyee.js";import"./useField-CRTyxwFR.js";import"./useFormReset-cU290hqo.js";import"./Virtualizer-BF60z3JU.js";import"./useFilter-DtjQmeg0.js";import"./getNodeText-C7rsLAt7.js";import"./BUIRoutingProvider-DtNlCk5b.js";import"./Link-D41HHlX4.js";import"./Tooltip-DVoZGZL4.js";import"./useTooltipTriggerState-mnpHL3xD.js";import"./VisuallyHidden-BRrbKTa0.js";import"./Tabs-Bb2Gg6XO.js";import"./useHasTabbableChild-CF33WaLf.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
